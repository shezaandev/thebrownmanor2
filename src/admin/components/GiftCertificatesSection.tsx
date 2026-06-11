import React, { useState, useEffect } from 'react';
import { Gift, Search, Plus, CheckCircle, XCircle, Clock, RefreshCw, AlertTriangle, Send, Copy, X } from 'lucide-react';
import {
  GiftCertificate, getAllCertificates, getCertificateByCode,
  createCertificate, redeemCertificate, cancelCertificate,
  formatCertDate, isCertificateExpired, calculateExpiryDate, markEmailSent
} from '../../lib/giftCertificates';
import { sendGiftCertificateEmail } from '../../lib/resend';
import { db } from '../../lib/firebase';
import { collection, query, orderBy, getDocs, updateDoc, doc, serverTimestamp, Timestamp } from 'firebase/firestore';

const CERTIFICATE_VALUES = [100, 200, 500, 1000, 2000];

const STATUS_CONFIG = {
  active: { label: 'Active', color: 'bg-green-100 text-green-700 border-green-200' },
  partial: { label: 'Partially Used', color: 'bg-blue-100 text-blue-700 border-blue-200' },
  redeemed: { label: 'Fully Redeemed', color: 'bg-gray-100 text-gray-500 border-gray-200' },
  expired: { label: 'Expired', color: 'bg-red-100 text-red-600 border-red-200' },
  cancelled: { label: 'Cancelled', color: 'bg-orange-100 text-orange-600 border-orange-200' },
};

export default function GiftCertificatesSection() {
  const [certificates, setCertificates] = useState<GiftCertificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'list' | 'requests' | 'issue' | 'redeem'>('list');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Pending Requests state
  const [pendingRequests, setPendingRequests] = useState<any[]>([]);
  const [pendingLoading, setPendingLoading] = useState(false);
  const [editingRequest, setEditingRequest] = useState<string | null>(null);
  const [editForms, setEditForms] = useState<Record<string, any>>({});
  const [generatingFor, setGeneratingFor] = useState<string | null>(null);

  // Toast notification system — replaces all alert()/confirm() calls
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Pending requests filter
  const [showProcessedRequests, setShowProcessedRequests] = useState(false);

  // Inline cancel confirm — stores the cert code pending cancel confirmation
  const [cancelConfirmCode, setCancelConfirmCode] = useState<string | null>(null);
  const [cancelConfirmPassword, setCancelConfirmPassword] = useState<string>('');

  // Clipboard copy feedback
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const copyToClipboard = (code: string) => {
    navigator.clipboard.writeText(code).then(() => {
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    });
  };

  // Issue form state
  const [issueForm, setIssueForm] = useState({
    buyerName: '',
    buyerEmail: '',
    recipientName: '',
    message: '',
    originalValue: 100,
    paymentConfirmed: false,
    sendEmailNow: true
  });
  const [issueLoading, setIssueLoading] = useState(false);
  const [issueSuccess, setIssueSuccess] = useState<string | null>(null);

  // Redeem state
  const [redeemCode, setRedeemCode] = useState('');
  const [foundCert, setFoundCert] = useState<GiftCertificate | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [redeemAmount, setRedeemAmount] = useState('');
  const [redeemService, setRedeemService] = useState('');
  const [redeemNotes, setRedeemNotes] = useState('');
  const [redeemLoading, setRedeemLoading] = useState(false);
  const [redeemSuccess, setRedeemSuccess] = useState(false);
  const [redeemError, setRedeemError] = useState<string | null>(null);

  const fetchPendingRequests = async () => {
    setPendingLoading(true);
    try {
      const q = query(
        collection(db, 'gift_requests'),
        orderBy('createdAt', 'desc')
      );
      const snap = await getDocs(q);
      setPendingRequests(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (err) {
      console.error('Error fetching pending requests:', err);
    } finally {
      setPendingLoading(false);
    }
  };

  const fetchCertificates = async () => {
    setLoading(true);
    try {
      const data = await getAllCertificates();
      setCertificates(data);
      fetchPendingRequests();
    } catch (err) {
      console.error('Error fetching certificates:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCertificates();
  }, []);

  useEffect(() => {
    if (activeTab === 'issue' || activeTab === 'requests') {
      fetchPendingRequests();
    }
  }, [activeTab]);

  const handleGenerateFromRequest = async (request: any) => {
    const form = editForms[request.id] || request;
    if (!form.paymentConfirmed) {
      showToast('Please mark payment as confirmed before generating the certificate.', 'error');
      return;
    }
    setGeneratingFor(request.id);
    try {
      const expiryDate = calculateExpiryDate();
      const code = await createCertificate({
        buyerName: form.buyerName || form.senderName || 'Unknown',
        buyerEmail: form.buyerEmail,
        recipientName: form.recipientName || 'Unknown',
        message: form.message || '',
        originalValue: form.value || form.originalValue,
        paymentConfirmed: true,
        purchaseDate: serverTimestamp(),
        expiryDate: Timestamp.fromDate(expiryDate),
      });
      const emailSent = await sendGiftCertificateEmail({
        buyerName: form.buyerName || form.senderName || 'Unknown',
        buyerEmail: form.buyerEmail,
        recipientName: form.recipientName || 'Unknown',
        certificateCode: code,
        value: form.value || form.originalValue,
        message: form.message || '',
        expiryDate: expiryDate.toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' }),
      });
      if (emailSent) await markEmailSent(code);
      // Mark request as processed in Firestore
      await updateDoc(doc(db, 'gift_requests', request.id), {
        processed: true,
        generatedCode: code,
        processedAt: serverTimestamp(),
      });
      showToast(`Certificate ${code} generated and emailed to ${form.buyerEmail}.`, 'success');
      fetchPendingRequests();
      fetchCertificates();
    } catch (err) {
      console.error('Error generating certificate from request:', err);
      showToast('Error generating certificate. Please try again.', 'error');
    } finally {
      setGeneratingFor(null);
    }
  };

  const handleIssueSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueForm.buyerName.trim() || !issueForm.buyerEmail.trim() || !issueForm.recipientName.trim()) {
      showToast('Please fill in all required fields.', 'error');
      return;
    }
    setIssueLoading(true);
    setIssueSuccess(null);
    try {
      const expiry = calculateExpiryDate();
      const code = await createCertificate({
        buyerName: issueForm.buyerName.trim(),
        buyerEmail: issueForm.buyerEmail.trim(),
        recipientName: issueForm.recipientName.trim(),
        message: issueForm.message.trim() || undefined,
        originalValue: issueForm.originalValue,
        paymentConfirmed: issueForm.paymentConfirmed,
        purchaseDate: new Date(),
        expiryDate: expiry,
      });

      if (!code) throw new Error('Failed to generate certificate code');

      if (issueForm.sendEmailNow && issueForm.paymentConfirmed) {
        await sendGiftCertificateEmail({
          buyerName: issueForm.buyerName.trim(),
          buyerEmail: issueForm.buyerEmail.trim(),
          recipientName: issueForm.recipientName.trim(),
          certificateCode: code,
          value: issueForm.originalValue,
          message: issueForm.message.trim() || undefined,
          expiryDate: expiry.toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' })
        });
        await markEmailSent(code);
      }

      setIssueSuccess(code);
      setIssueForm({
        buyerName: '',
        buyerEmail: '',
        recipientName: '',
        message: '',
        originalValue: 100,
        paymentConfirmed: false,
        sendEmailNow: true
      });
      fetchCertificates();
    } catch (err) {
      console.error('Error issuing certificate:', err);
      showToast('Failed to issue certificate. Check console for details.', 'error');
    } finally {
      setIssueLoading(false);
    }
  };

  const handleSearchCode = async () => {
    if (!redeemCode.trim()) return;
    setSearchLoading(true);
    setFoundCert(null);
    setRedeemError(null);
    setRedeemSuccess(false);
    try {
      const cert = await getCertificateByCode(redeemCode);
      if (snapIsAvailableAndValid(cert)) {
        setFoundCert(cert);
      } else {
        setRedeemError('Certificate not found');
      }
    } catch (err) {
      console.error(err);
      setRedeemError('Error searching for certificate');
    } finally {
      setSearchLoading(false);
    }
  };

  // Safe typeguard checker helper
  const snapIsAvailableAndValid = (cert: GiftCertificate | null): cert is GiftCertificate => {
    return cert !== null && cert !== undefined && typeof cert.code === 'string';
  };

  const handleApplyRedemption = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!foundCert) return;
    const amount = parseFloat(redeemAmount);
    if (isNaN(amount) || amount <= 0) {
      setRedeemError('Please enter a valid numeric amount');
      return;
    }
    setRedeemLoading(true);
    setRedeemError(null);
    try {
      const res = await redeemCertificate(foundCert.code, amount, redeemService, redeemNotes);
      if (res.success) {
        setRedeemSuccess(true);
        setRedeemAmount('');
        setRedeemService('');
        setRedeemNotes('');
        fetchCertificates();
        const updated = await getCertificateByCode(foundCert.code);
        setFoundCert(updated);
      } else {
        setRedeemError(res.error || 'Redemption failed');
      }
    } catch (err) {
      console.error(err);
      setRedeemError('Error logging redemption');
    } finally {
      setRedeemLoading(false);
    }
  };

  const handleSendEmail = async (cert: GiftCertificate) => {
    try {
      const expiryStr = formatCertDate(cert.expiryDate);
      const success = await sendGiftCertificateEmail({
        buyerName: cert.buyerName,
        buyerEmail: cert.buyerEmail,
        recipientName: cert.recipientName,
        certificateCode: cert.code,
        value: cert.originalValue,
        message: cert.message || undefined,
        expiryDate: expiryStr
      });
      if (success) {
        await markEmailSent(cert.code);
        showToast(`Email dispatched to ${cert.buyerEmail} via Resend.`, 'success');
        fetchCertificates();
      } else {
        showToast('Dispatched failed. Ensure Resend API keys are set.', 'error');
      }
    } catch (err) {
      console.error('Error sending certificate email:', err);
      showToast('Failed to dispatch certificate email.', 'error');
    }
  };

  const handleCancelClick = (code: string) => {
    setCancelConfirmCode(code);
    setCancelConfirmPassword('');
  };

  const handleCancelConfirm = async (code: string) => {
    if (cancelConfirmPassword !== 'CANCEL_CONFIRM') {
      showToast('Incorrect authorization password. Cancellation denied.', 'error');
      return;
    }
    try {
      await cancelCertificate(code);
      showToast(`Certificate ${code} was successfully cancelled.`, 'success');
      fetchCertificates();
    } catch (err) {
      console.error('Error cancelling certificate:', err);
      showToast('Failed to cancel the certificate.', 'error');
    } finally {
      setCancelConfirmCode(null);
      setCancelConfirmPassword('');
    }
  };

  const filteredCertificates = certificates.filter(cert => {
    const queryLower = searchQuery.toLowerCase();
    const matchesSearch = 
      cert.code.toLowerCase().includes(queryLower) ||
      cert.buyerName.toLowerCase().includes(queryLower) ||
      cert.buyerEmail.toLowerCase().includes(queryLower) ||
      cert.recipientName.toLowerCase().includes(queryLower);
    
    if (filterStatus === 'all') return matchesSearch;
    return cert.status === filterStatus && matchesSearch;
  });

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-rose/10 pb-5">
        <div>
          <h2 className="font-serif text-2xl font-light text-charcoal flex items-center gap-2">
            <Gift className="w-6 h-6 text-rose" />
            Gift Certificates
          </h2>
          <p className="text-xs text-charcoal-light font-sans mt-1">
            Issue, track and securely redeem boutique physical representation gift codes.
          </p>
        </div>
        <div className="flex flex-wrap bg-cream/80 border border-rose/15 rounded-sm p-1 gap-1">
          <button
            onClick={() => setActiveTab('list')}
            className={`px-3 py-2 text-xs uppercase tracking-wider font-semibold rounded-xs transition-colors cursor-pointer ${
              activeTab === 'list' ? 'bg-rose text-cream' : 'text-charcoal-light hover:text-charcoal'
            }`}
          >
            Dashboard
          </button>
          <button
            onClick={() => setActiveTab('requests')}
            className={`px-3 py-2 text-xs uppercase tracking-wider font-semibold rounded-xs transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'requests' ? 'bg-rose text-cream' : 'text-charcoal-light hover:text-charcoal'
            }`}
          >
            <span>Requests</span>
            {pendingRequests.filter(r => !r.processed).length > 0 && (
              <span className="inline-flex items-center justify-center px-1.5 py-0.5 text-[9px] font-bold leading-none text-white bg-rose rounded-full">
                {pendingRequests.filter(r => !r.processed).length}
              </span>
            )}
          </button>
          <button
            onClick={() => { setActiveTab('issue'); setIssueSuccess(null); }}
            className={`px-3 py-2 text-xs uppercase tracking-wider font-semibold rounded-xs transition-colors cursor-pointer ${
              activeTab === 'issue' ? 'bg-rose text-cream' : 'text-charcoal-light hover:text-charcoal'
            }`}
          >
            Issue Certificate
          </button>
          <button
            onClick={() => { setActiveTab('redeem'); setRedeemSuccess(false); setFoundCert(null); }}
            className={`px-3 py-2 text-xs uppercase tracking-wider font-semibold rounded-xs transition-colors cursor-pointer ${
              activeTab === 'redeem' ? 'bg-rose text-cream' : 'text-charcoal-light hover:text-charcoal'
            }`}
          >
            Redeem Code
          </button>
        </div>
      </div>

      {/* DASHBOARD LIST TAB */}
      {activeTab === 'list' && (() => {
        const activeLiabilities = certificates
          .filter(c => c.status === 'active' || c.status === 'partial')
          .reduce((sum, c) => sum + (c.remainingBalance || 0), 0);

        const unredeemedCount = certificates.filter(c => c.status === 'active' || c.status === 'partial').length;
        const fullyClaimedCount = certificates.filter(c => c.status === 'redeemed').length;
        const inactiveCount = certificates.filter(c => c.status === 'cancelled' || c.status === 'expired').length;

        return (
          <div className="space-y-6">
            {/* Stats Summary Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 bg-white border border-rose/10 rounded-sm shadow-xs">
                <p className="text-[10px] uppercase font-sans text-charcoal-light font-bold tracking-wider">Active Liabilities</p>
                <p className="font-serif text-xl text-rose font-bold mt-1">A${activeLiabilities.toLocaleString('en-AU', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}</p>
              </div>
              <div className="p-4 bg-white border border-rose/10 rounded-sm shadow-xs">
                <p className="text-[10px] uppercase font-sans text-charcoal-light font-bold tracking-wider">Unredeemed Cards</p>
                <p className="font-serif text-xl text-charcoal font-semibold mt-1">{unredeemedCount}</p>
              </div>
              <div className="p-4 bg-white border border-rose/10 rounded-sm shadow-xs">
                <p className="text-[10px] uppercase font-sans text-charcoal-light font-bold tracking-wider">Fully Claimed</p>
                <p className="font-serif text-xl text-charcoal font-semibold mt-1">{fullyClaimedCount}</p>
              </div>
              <div className="p-4 bg-white border border-rose/10 rounded-sm shadow-xs">
                <p className="text-[10px] uppercase font-sans text-charcoal-light font-bold tracking-wider">Inactive / Forfeited</p>
                <p className="font-serif text-xl text-charcoal-light font-normal mt-1">{inactiveCount}</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
              {/* Search Input */}
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-charcoal-light/50" />
                <input
                  type="text"
                  placeholder="Search certificate, name, email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-sm border border-cream-dark/40 rounded-xs bg-cream focus:outline-hidden focus:border-rose transition-colors font-sans"
                />
              </div>

              {/* Filter Buttons */}
              <div className="flex flex-wrap gap-1.5 w-full sm:w-auto">
                {['all', 'active', 'partial', 'redeemed', 'expired', 'cancelled'].map((status) => (
                  <button
                    key={status}
                    onClick={() => setFilterStatus(status)}
                    className={`px-3 py-1 text-xs rounded-xs font-sans transition-colors cursor-pointer border ${
                      filterStatus === status
                        ? 'bg-rose/10 border-rose text-rose font-medium'
                        : 'bg-white border-cream-dark/20 text-charcoal-light hover:text-charcoal'
                    }`}
                  >
                    {status === 'all' ? 'All Statuses' : status.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="text-center py-12 bg-cream-light border border-rose/10 rounded-sm">
                <RefreshCw className="w-8 h-8 text-rose animate-spin mx-auto mb-2" />
                <p className="text-sm text-charcoal-light">Syncing certificates history from Firestore...</p>
              </div>
            ) : filteredCertificates.length === 0 ? (
              <div className="text-center py-16 bg-cream-light border border-rose/10 rounded-sm">
                <Gift className="w-12 h-12 text-rose/30 mx-auto mb-2" />
                <h3 className="font-serif text-lg text-charcoal font-light">No certificates found</h3>
                <p className="text-xs text-charcoal-light font-sans max-w-xs mx-auto mt-1">
                  There are no gift certificates currently registered matching the selected criteria.
                </p>
              </div>
            ) : (
              <div className="bg-white border border-rose/15 rounded-sm overflow-x-auto shadow-xs">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-cream text-charcoal-light text-xs uppercase tracking-wider border-b border-rose/10">
                      <th className="py-4 px-4 font-sans font-semibold">Code</th>
                      <th className="py-4 px-4 font-sans font-semibold">Recipient</th>
                      <th className="py-4 px-4 font-sans font-semibold">Value / Balance</th>
                      <th className="py-4 px-4 font-sans font-semibold">Buyer Details</th>
                      <th className="py-4 px-4 font-sans font-semibold">Status</th>
                      <th className="py-4 px-4 font-sans font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-rose/5 text-sm">
                    {filteredCertificates.map((cert) => {
                      const statusVal = cert.status || 'active';
                      const activeConfig = STATUS_CONFIG[statusVal] || STATUS_CONFIG.active;

                      // Check if expiring soon (active or partial, non-expired, within 30 days)
                      let showExpiringSoon = false;
                      try {
                        const expiryDate = cert.expiryDate instanceof Timestamp 
                          ? cert.expiryDate.toDate() 
                          : (cert.expiryDate && (cert.expiryDate as any).toDate 
                              ? (cert.expiryDate as any).toDate() 
                              : new Date(cert.expiryDate));
                        if ((statusVal === 'active' || statusVal === 'partial') && expiryDate) {
                          const msDiff = expiryDate.getTime() - Date.now();
                          const daysLeft = Math.ceil(msDiff / (1000 * 60 * 60 * 24));
                          if (daysLeft >= 0 && daysLeft <= 30) {
                            showExpiringSoon = true;
                          }
                        }
                      } catch (e) {
                        console.error('Error calculating expiry difference:', e);
                      }

                      return (
                        <tr key={cert.code} className="hover:bg-cream/20 transition-colors">
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-semibold tracking-wider text-rose text-xs bg-blush-light/50 px-2 py-1 rounded-sm border border-rose/10">
                                {cert.code}
                              </span>
                              <button
                                onClick={() => copyToClipboard(cert.code)}
                                title="Copy Code"
                                className="text-charcoal-light/40 hover:text-rose p-1 transition-colors cursor-pointer rounded-sm hover:bg-rose/5"
                              >
                                {copiedCode === cert.code ? (
                                  <span className="text-[10px] text-green-600 font-sans font-bold">Copied!</span>
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                            <div className="text-[10px] text-charcoal-light mt-1 font-sans flex items-center flex-wrap gap-1">
                              <span>Expires: {formatCertDate(cert.expiryDate)}</span>
                              {showExpiringSoon && (
                                <span className="inline-flex items-center px-1.5 py-0.5 text-[8px] font-bold text-red-700 bg-red-100 border border-red-200 rounded-xs uppercase tracking-wide">
                                  Expiring Soon
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <p className="font-medium text-charcoal text-xs">{cert.recipientName}</p>
                            {cert.message && (
                              <p className="text-[10px] italic text-charcoal-light/75 max-w-[150px] truncate mt-0.5">
                                "{cert.message}"
                              </p>
                            )}
                          </td>
                          <td className="py-4 px-4">
                            <p className="font-serif text-charcoal text-xs">
                              <span className="text-rose font-medium">A${cert.remainingBalance}</span> 
                              <span className="text-charcoal-light"> of A${cert.originalValue}</span>
                            </p>
                          </td>
                          <td className="py-4 px-4">
                            <p className="text-xs text-charcoal">{cert.buyerName}</p>
                            <p className="text-[10px] text-charcoal-light">{cert.buyerEmail}</p>
                          </td>
                          <td className="py-4 px-4">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold border ${activeConfig.color}`}>
                              {activeConfig.label}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-right space-x-2">
                            <button
                              onClick={() => handleSendEmail(cert)}
                              disabled={cert.status === 'cancelled' || cert.status === 'redeemed'}
                              className={`px-2.5 py-1.5 rounded-xs text-[11px] font-semibold font-sans uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer transition-colors ${
                                cert.emailSent 
                                  ? 'bg-cream text-charcoal-light border border-cream-dark hover:bg-cream-dark' 
                                  : 'bg-rose text-cream hover:bg-blush-dark'
                              } disabled:opacity-30 disabled:cursor-not-allowed`}
                            >
                              <Send className="w-3 h-3" />
                              {cert.emailSent ? 'Resend' : 'Send'}
                            </button>
                            
                            {cert.status !== 'cancelled' && cert.status !== 'redeemed' && (
                              <button
                                onClick={() => handleCancelClick(cert.code)}
                                className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 hover:border-red-300 rounded-xs text-[11px] font-semibold font-sans uppercase tracking-wider cursor-pointer"
                              >
                                Cancel
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })()}

      {/* REQUESTS LIST TAB */}
      {activeTab === 'requests' && (
        <div className="space-y-4 max-w-4xl mx-auto">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-rose/10 pb-4">
            <div>
              <h3 className="font-serif text-lg text-charcoal font-light">Client Certificate Requests</h3>
              <p className="text-xs text-charcoal-light font-sans mt-0.5">Approve and generate codes from digital checkout form submissions</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex bg-cream/85 border border-rose/15 rounded-sm p-0.5">
                <button
                  type="button"
                  onClick={() => setShowProcessedRequests(false)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-xs transition-colors cursor-pointer ${
                    !showProcessedRequests ? 'bg-rose text-cream' : 'text-charcoal-light hover:text-charcoal'
                  }`}
                >
                  Unprocessed ({pendingRequests.filter(r => !r.processed).length})
                </button>
                <button
                  type="button"
                  onClick={() => setShowProcessedRequests(true)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-xs transition-colors cursor-pointer ${
                    showProcessedRequests ? 'bg-rose text-cream' : 'text-charcoal-light hover:text-charcoal'
                  }`}
                >
                  All History ({pendingRequests.length})
                </button>
              </div>
              <button
                type="button"
                onClick={fetchPendingRequests}
                className="p-1.5 border border-cream-dark/40 rounded-xs hover:border-rose text-charcoal-light hover:text-rose transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${pendingLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {pendingLoading ? (
            <div className="text-center py-12 bg-cream-light border border-rose/10 rounded-sm">
              <RefreshCw className="w-8 h-8 text-rose animate-spin mx-auto mb-2" />
              <p className="text-sm text-charcoal-light">Reloading digital requests...</p>
            </div>
          ) : pendingRequests.length === 0 ? (
            <div className="text-center py-16 bg-cream-light border border-rose/10 rounded-sm">
              <Gift className="w-12 h-12 text-rose/30 mx-auto mb-2" />
              <h3 className="font-serif text-lg text-charcoal font-light">No requests received</h3>
              <p className="text-xs text-charcoal-light font-sans max-w-xs mx-auto mt-1">
                There are no client-submitted gift certificate requests in the database yet.
              </p>
            </div>
          ) : (() => {
            const displayedRequests = pendingRequests.filter(r => showProcessedRequests ? true : !r.processed);
            
            if (displayedRequests.length === 0) {
              return (
                <div className="text-center py-12 bg-cream-light border border-rose/10 rounded-sm">
                  <p className="text-sm text-charcoal-light font-sans">No requests match the active filter criteria.</p>
                </div>
              );
            }

            return (
              <div className="space-y-4">
                {displayedRequests.map((request) => {
                  const isEditing = editingRequest === request.id;
                  const form = editForms[request.id] || request;

                  // Safe date parsing
                  let requestDateStr = 'Unknown date';
                  if (request.createdAt) {
                    try {
                      const d = request.createdAt.toDate ? request.createdAt.toDate() : new Date(request.createdAt);
                      requestDateStr = d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }) + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                    } catch (e) {
                      console.error(e);
                    }
                  }

                  return (
                    <div key={request.id} className={`bg-white border rounded-sm p-5 space-y-4 shadow-3xs transition-all ${
                      request.processed ? 'border-green-200/60 bg-green-50/5 opacity-80' : 'border-rose/15 hover:border-rose/30'
                    }`}>
                      {/* Request header */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-serif text-base text-charcoal font-semibold">
                              {request.recipientName || 'Unknown Recipient'}
                            </span>
                            {request.processed ? (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-green-100 text-green-700 border border-green-200 font-semibold font-sans">
                                ✓ Processed — Code: {request.generatedCode}
                              </span>
                            ) : (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 border border-amber-200 font-semibold font-sans">
                                ⏳ Pending Review
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-charcoal-light font-sans">
                            Buyer: <strong>{request.buyerName || request.senderName || 'Unknown'}</strong> ({request.buyerEmail})
                            <span className="mx-1.5">·</span>
                            Requested Value: <strong className="text-rose">A${request.value || request.originalValue}</strong>
                          </p>
                          <p className="text-[10px] text-charcoal-light/60 font-sans">Received: {requestDateStr}</p>
                          {request.message && !isEditing && (
                            <p className="text-xs text-charcoal-light/90 italic font-sans mt-2 leading-relaxed bg-cream/30 p-2 border-l border-rose/15">
                              "{request.message}"
                            </p>
                          )}
                        </div>

                        {!request.processed && (
                          <button
                            type="button"
                            onClick={() => {
                              if (isEditing) {
                                setEditingRequest(null);
                              } else {
                                setEditingRequest(request.id);
                                setEditForms(prev => ({ ...prev, [request.id]: { 
                                  buyerName: request.buyerName || request.senderName || '',
                                  buyerEmail: request.buyerEmail || '',
                                  recipientName: request.recipientName || '',
                                  value: request.value || request.originalValue || 100,
                                  message: request.message || '',
                                  paymentConfirmed: !!request.paymentConfirmed
                                } }));
                              }
                            }}
                            className="text-xs bg-white border border-cream-dark hover:border-rose text-charcoal-light hover:text-rose px-3 py-1.5 rounded-xs transition-colors cursor-pointer font-sans shrink-0"
                          >
                            {isEditing ? 'Cancel' : 'Edit Request'}
                          </button>
                        )}
                      </div>

                      {/* Editable Fields */}
                      {isEditing && !request.processed && (
                        <div className="space-y-3.5 p-4 bg-cream/30 rounded-xs border border-rose/10">
                          <p className="text-[10px] uppercase tracking-wider text-rose font-bold font-sans">Edit Request Parameters</p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div className="space-y-1">
                              <label className="text-[10px] uppercase font-semibold text-charcoal-light font-sans">Buyer Name</label>
                              <input
                                type="text"
                                value={form.buyerName || ''}
                                onChange={e => setEditForms(prev => ({ ...prev, [request.id]: { ...form, buyerName: e.target.value } }))}
                                className="w-full px-3 py-1.5 text-sm border border-cream-dark/45 rounded-xs bg-white focus:outline-hidden focus:border-rose font-sans"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] uppercase font-semibold text-charcoal-light font-sans">Buyer Email</label>
                              <input
                                type="email"
                                value={form.buyerEmail || ''}
                                onChange={e => setEditForms(prev => ({ ...prev, [request.id]: { ...form, buyerEmail: e.target.value } }))}
                                className="w-full px-3 py-1.5 text-sm border border-cream-dark/45 rounded-xs bg-white focus:outline-hidden focus:border-rose font-sans"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] uppercase font-semibold text-charcoal-light font-sans">Recipient Name</label>
                              <input
                                type="text"
                                value={form.recipientName || ''}
                                onChange={e => setEditForms(prev => ({ ...prev, [request.id]: { ...form, recipientName: e.target.value } }))}
                                className="w-full px-3 py-1.5 text-sm border border-cream-dark/45 rounded-xs bg-white focus:outline-hidden focus:border-rose font-sans"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] uppercase font-semibold text-charcoal-light font-sans">Value (A$)</label>
                              <input
                                type="number"
                                value={form.value || ''}
                                onChange={e => setEditForms(prev => ({ ...prev, [request.id]: { ...form, value: Number(e.target.value) } }))}
                                className="w-full px-3 py-1.5 text-sm border border-cream-dark/45 rounded-xs bg-white focus:outline-hidden focus:border-rose font-sans"
                              />
                            </div>
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] uppercase font-semibold text-charcoal-light font-sans">Greeting Message</label>
                            <input
                              type="text"
                              value={form.message || ''}
                              onChange={e => setEditForms(prev => ({ ...prev, [request.id]: { ...form, message: e.target.value } }))}
                              className="w-full px-3 py-1.5 text-sm border border-cream-dark/45 rounded-xs bg-white focus:outline-hidden focus:border-rose font-sans"
                            />
                          </div>
                          <div className="flex justify-end pt-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingRequest(null);
                                showToast('Custom request details temporary cached. Hit Generate below when payment is ready.', 'info');
                              }}
                              className="px-4 py-2 bg-rose hover:bg-blush-dark text-cream text-[10px] uppercase font-bold tracking-wider rounded-xs transition-colors cursor-pointer"
                            >
                              Save Offline Changes
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Payment & Approval Controls */}
                      {!request.processed && (
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-3 border-t border-rose/5">
                          <button
                            type="button"
                            className="flex items-center gap-2 cursor-pointer text-left"
                            onClick={() => {
                              const current = editForms[request.id] || { 
                                buyerName: request.buyerName || request.senderName || '',
                                buyerEmail: request.buyerEmail || '',
                                recipientName: request.recipientName || '',
                                value: request.value || request.originalValue || 100,
                                message: request.message || '',
                                paymentConfirmed: false 
                              };
                              setEditForms(prev => ({ ...prev, [request.id]: { ...current, paymentConfirmed: !current.paymentConfirmed } }));
                              if (editingRequest !== request.id) {
                                setEditingRequest(request.id);
                              }
                            }}
                          >
                            <div className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-all ${
                              (editForms[request.id]?.paymentConfirmed) ? 'bg-rose border-rose' : 'border-amber-400 bg-amber-50'
                            }`}>
                              {editForms[request.id]?.paymentConfirmed && <CheckCircle className="w-3 h-3 text-cream" />}
                            </div>
                            <span className="text-xs font-semibold font-sans uppercase tracking-wider text-charcoal">
                              Mark Payment as Confirmed
                            </span>
                          </button>
                          
                          <div className="flex items-center gap-2.5">
                            {!editForms[request.id]?.paymentConfirmed && (
                              <span className="text-[10px] text-amber-600/90 font-sans italic">
                                * Confirm payment to generate
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleGenerateFromRequest(request)}
                              disabled={!editForms[request.id]?.paymentConfirmed || generatingFor === request.id}
                              className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose hover:bg-blush-dark text-cream text-xs uppercase tracking-wider font-semibold rounded-xs transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed font-sans shrink-0"
                            >
                              {generatingFor === request.id ? (
                                <><RefreshCw className="w-3.5 h-3.5 animate-spin" /> Generating...</>
                              ) : (
                                <><Plus className="w-3.5 h-3.5" /> Generate & Email Certificate</>
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}

      {/* ISSUE CERTIFICATE TAB */}
      {activeTab === 'issue' && (
        <div className="max-w-2xl mx-auto">
          {issueSuccess ? (
            <div className="p-8 bg-green-50 border border-green-200 rounded-sm text-center space-y-4 shadow-sm">
              <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center mx-auto text-green-600">
                <CheckCircle className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-xl font-light text-green-900">Certificate Issued Successfully</h3>
              <p className="text-sm text-green-800 font-sans">
                A secure unpredictable gift voucher has been generated in the database with the unique code:
              </p>
              <div className="inline-block px-4 py-2.5 bg-green-150 border border-green-300 text-green-800 font-mono font-bold tracking-widest text-lg rounded-sm">
                {issueSuccess}
              </div>
              <p className="text-[11px] text-green-700 font-sans max-w-sm mx-auto">
                Any requested notification emails have been queued and sent to the client via our Resend SMTP channel.
              </p>
              <button
                onClick={() => setIssueSuccess(null)}
                className="mt-4 px-6 py-2.5 bg-green-700 hover:bg-green-800 text-white text-xs uppercase tracking-wider font-semibold rounded-xs shadow-xs"
              >
                Create Another
              </button>
            </div>
          ) : (
            <form onSubmit={handleIssueSubmit} className="bg-white border border-rose/15 rounded-sm p-6 space-y-5 shadow-xs">
              <h3 className="font-serif text-lg text-charcoal font-light border-b border-rose/10 pb-2">
                Generate Custom Gift Voucher
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs uppercase tracking-wider text-charcoal-light font-semibold font-sans">
                    Buyer Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={issueForm.buyerName}
                    onChange={(e) => setIssueForm({ ...issueForm, buyerName: e.target.value })}
                    placeholder="e.g. Thomas Shelby"
                    className="w-full px-3 py-2 text-sm border border-cream-dark/40 rounded-xs bg-cream focus:outline-hidden focus:border-rose font-sans"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs uppercase tracking-wider text-charcoal-light font-semibold font-sans">
                    Buyer Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={issueForm.buyerEmail}
                    onChange={(e) => setIssueForm({ ...issueForm, buyerEmail: e.target.value })}
                    placeholder="e.g. thomas@shelby.co"
                    className="w-full px-3 py-2 text-sm border border-cream-dark/40 rounded-xs bg-cream focus:outline-hidden focus:border-rose font-sans"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs uppercase tracking-wider text-charcoal-light font-semibold font-sans">
                  Recipient Name *
                </label>
                <input
                  type="text"
                  required
                  value={issueForm.recipientName}
                  onChange={(e) => setIssueForm({ ...issueForm, recipientName: e.target.value })}
                  placeholder="Who is this card being made out to?"
                  className="w-full px-3 py-2 text-sm border border-cream-dark/40 rounded-xs bg-cream focus:outline-hidden focus:border-rose font-sans"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs uppercase tracking-wider text-charcoal-light font-semibold font-sans">
                  Certificate Value (A$) *
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {CERTIFICATE_VALUES.map((val) => (
                    <button
                      type="button"
                      key={val}
                      onClick={() => setIssueForm({ ...issueForm, originalValue: val })}
                      className={`py-2 text-xs font-semibold rounded-xs border transition-colors cursor-pointer ${
                        issueForm.originalValue === val
                          ? 'bg-rose text-cream border-rose'
                          : 'bg-cream text-charcoal border-cream-dark/40 hover:border-rose/50'
                      }`}
                    >
                      ${val}
                    </button>
                  ))}
                  <div className="col-span-5 sm:col-span-1 mt-2 sm:mt-0">
                    <input
                      type="number"
                      placeholder="Custom"
                      value={CERTIFICATE_VALUES.includes(issueForm.originalValue) ? '' : issueForm.originalValue}
                      onChange={(e) => {
                        const v = parseInt(e.target.value, 10);
                        if (!isNaN(v)) {
                          setIssueForm({ ...issueForm, originalValue: v });
                        }
                      }}
                      className="w-full px-3 py-1.5 text-center text-xs border border-cream-dark/40 rounded-xs bg-cream focus:outline-hidden focus:border-rose font-sans"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs uppercase tracking-wider text-charcoal-light font-semibold font-sans">
                  Custom Personal Message
                </label>
                <textarea
                  value={issueForm.message}
                  onChange={(e) => setIssueForm({ ...issueForm, message: e.target.value })}
                  placeholder="Enter a custom greeting for the beautifully generated email template..."
                  rows={3}
                  className="w-full px-3 py-2 text-sm border border-cream-dark/40 rounded-xs bg-cream focus:outline-hidden focus:border-rose font-sans resize-none"
                />
              </div>

              <div className="space-y-3 p-4 bg-cream/70 border border-rose/10 rounded-sm">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="paymentConfirmed"
                    checked={issueForm.paymentConfirmed}
                    onChange={(e) => setIssueForm({ ...issueForm, paymentConfirmed: e.target.checked })}
                    className="rounded-xs text-rose focus:ring-rose cursor-pointer"
                  />
                  <label htmlFor="paymentConfirmed" className="text-xs font-semibold text-charcoal uppercase tracking-wider cursor-pointer font-sans">
                    Mark Payment as Confirmed
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="sendEmailNow"
                    disabled={!issueForm.paymentConfirmed}
                    checked={issueForm.sendEmailNow && issueForm.paymentConfirmed}
                    onChange={(e) => setIssueForm({ ...issueForm, sendEmailNow: e.target.checked })}
                    className="rounded-xs text-rose focus:ring-rose cursor-pointer disabled:opacity-40"
                  />
                  <label htmlFor="sendEmailNow" className={`text-xs font-semibold text-charcoal uppercase tracking-wider cursor-pointer font-sans ${!issueForm.paymentConfirmed ? 'opacity-40' : ''}`}>
                    Email Certificate to Client Immediately via Resend
                  </label>
                </div>
              </div>

              <button
                type="submit"
                disabled={issueLoading}
                className="w-full py-3 bg-rose hover:bg-blush-dark text-cream text-xs uppercase tracking-widest font-semibold rounded-xs shadow-md transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {issueLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Issuing Certificate...</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4" />
                    <span>Issue Certificate</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      )}

      {/* REDEEM CODE TAB */}
      {activeTab === 'redeem' && (
        <div className="max-w-2xl mx-auto">
          <div className="bg-white border border-rose/15 rounded-sm p-6 space-y-6 shadow-xs">
            <h3 className="font-serif text-lg text-charcoal font-light border-b border-rose/10 pb-2">
              Apply Live Redemption & Deductions
            </h3>

            {/* Step 1 Search */}
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-wider text-charcoal-light font-semibold font-sans block">
                Step 1: Locate Certificate Code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. BM-A6R4-2026"
                  value={redeemCode}
                  onChange={(e) => setRedeemCode(e.target.value.toUpperCase())}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleSearchCode(); }}
                  className="flex-1 px-4 py-2.5 text-sm uppercase font-mono tracking-widest border border-cream-dark/40 rounded-xs bg-cream focus:outline-hidden focus:border-rose text-charcoal"
                />
                <button
                  type="button"
                  onClick={handleSearchCode}
                  disabled={searchLoading}
                  className="px-6 py-2.5 bg-rose hover:bg-blush-dark text-cream text-xs uppercase tracking-wider font-semibold rounded-xs transition-colors cursor-pointer disabled:opacity-65"
                >
                  {searchLoading ? 'Scanning...' : 'Search'}
                </button>
              </div>
              {redeemError && (
                <p className="text-xs text-red-500 font-sans flex items-center gap-1.5 bg-red-50 border border-red-150 p-2.5 rounded-sm">
                  <AlertTriangle className="w-4 h-4 text-red-500" />
                  {redeemError}
                </p>
              )}
            </div>

            {/* Step 2 Form (Display details + inputs) */}
            {foundCert && (
              <div className="border border-rose/15 rounded-sm p-4 bg-cream/30 space-y-4">
                <div className="border-b border-rose/10 pb-3 flex justify-between items-start">
                  <div>
                    <h4 className="font-serif text-lg text-charcoal">{foundCert.recipientName}</h4>
                    <p className="text-xs text-charcoal-light font-sans mt-0.5">
                      Purchased by: {foundCert.buyerName} ({foundCert.buyerEmail})
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-semibold text-xs tracking-wider text-rose bg-blush-light px-2 py-0.5 rounded-sm">
                      {foundCert.code}
                    </span>
                    <p className="text-[10px] text-charcoal-light font-sans mt-1">
                      Expires: {formatCertDate(foundCert.expiryDate)}
                    </p>
                    {/* Status badge */}
                    <div className="mt-2 flex justify-end">
                      <span className={`text-xs px-2.5 py-1 rounded-full border font-semibold font-sans ${
                        foundCert.status === 'active'
                          ? 'bg-green-100 text-green-700 border-green-200'
                          : foundCert.status === 'partial'
                          ? 'bg-blue-100 text-blue-700 border-blue-200'
                          : foundCert.status === 'redeemed'
                          ? 'bg-gray-100 text-gray-500 border-gray-200'
                          : foundCert.status === 'expired'
                          ? 'bg-red-100 text-red-600 border-red-200'
                          : foundCert.status === 'cancelled'
                          ? 'bg-orange-100 text-orange-600 border-orange-200'
                          : 'bg-gray-100 text-gray-500 border-gray-200'
                      }`}>
                        {foundCert.status === 'active' && '● Active'}
                        {foundCert.status === 'partial' && '◑ Partially Used'}
                        {foundCert.status === 'redeemed' && '✓ Fully Redeemed'}
                        {foundCert.status === 'expired' && '✕ Expired'}
                        {foundCert.status === 'cancelled' && '✕ Cancelled'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-center">
                  <div className="p-3 bg-white border border-rose/10 rounded-sm">
                    <p className="text-[10px] uppercase font-sans text-charcoal-light">Original Value</p>
                    <p className="font-serif text-xl text-charcoal font-semibold mt-1">A${foundCert.originalValue}</p>
                  </div>
                  <div className="p-3 bg-white border border-rose/10 rounded-sm">
                    <p className="text-[10px] uppercase font-sans text-charcoal-light">Remaining balance</p>
                    <p className="font-serif text-xl text-rose font-bold mt-1">A${foundCert.remainingBalance}</p>
                  </div>
                </div>

                {foundCert.redemptions && foundCert.redemptions.length > 0 && (
                  <div className="space-y-1.5">
                    <h5 className="text-xs uppercase tracking-wider text-charcoal-light font-bold font-sans">
                      Redemption log
                    </h5>
                    <div className="divide-y divide-rose/5 bg-white border border-rose/10 rounded-xs text-xs space-y-1 p-2">
                      {foundCert.redemptions.map((red, index) => (
                        <div key={index} className="py-2 flex justify-between">
                          <div>
                            <p className="font-semibold text-charcoal-dark">{red.service || 'Bespoke Artistry'}</p>
                            <p className="text-[10px] text-charcoal-light leading-normal">{red.date} {red.notes ? `· "${red.notes}"` : ''}</p>
                          </div>
                          <p className="font-mono font-bold text-red-500 shrink-0 select-none">-A${red.amount}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {redeemSuccess ? (
                  <div className="bg-green-50 border border-green-200 rounded-sm p-4 text-center space-y-1">
                    <p className="text-sm font-semibold text-green-900 flex items-center justify-center gap-1.5">
                      <CheckCircle className="w-4 h-4 text-green-500" />
                      Deduction Processed Successfully
                    </p>
                    <p className="text-xs text-green-800 font-sans">
                      The certificate remaining balance has been recalculated.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleApplyRedemption} className="space-y-3.5 bg-white border border-rose/10 rounded-sm p-4">
                    <h4 className="text-xs uppercase tracking-wider text-rose font-bold font-sans">
                      Register New Redemption / Check-Out Deduction
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase tracking-wider text-charcoal-light font-semibold font-sans">
                          Redemption Amount (A$) *
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          required
                          value={redeemAmount}
                          onChange={(e) => setRedeemAmount(e.target.value)}
                          placeholder="e.g. 100.00"
                          max={foundCert.remainingBalance}
                          className="w-full px-3 py-1.5 text-sm border border-cream-dark/40 rounded-xs bg-cream focus:outline-hidden focus:border-rose font-sans"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] uppercase tracking-wider text-charcoal-light font-semibold font-sans">
                          Service Rendered
                        </label>
                        <input
                          type="text"
                          value={redeemService}
                          onChange={(e) => setRedeemService(e.target.value)}
                          placeholder="e.g. Signature Brow Sculpt"
                          className="w-full px-3 py-1.5 text-sm border border-cream-dark/40 rounded-xs bg-cream focus:outline-hidden focus:border-rose font-sans"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] uppercase tracking-wider text-charcoal-light font-semibold font-sans">
                        Redemption Notes / Remarks
                      </label>
                      <input
                        type="text"
                        value={redeemNotes}
                        onChange={(e) => setRedeemNotes(e.target.value)}
                        placeholder="e.g. Partial check-out during June 9 visit"
                        className="w-full px-3 py-1.5 text-sm border border-cream-dark/40 rounded-xs bg-cream focus:outline-hidden focus:border-rose font-sans"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={redeemLoading || foundCert.status === 'cancelled' || foundCert.status === 'redeemed' || foundCert.remainingBalance <= 0}
                      className="w-full py-2.5 bg-rose hover:bg-blush-dark text-cream text-xs uppercase tracking-wider font-semibold rounded-xs shadow-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
                    >
                      {redeemLoading ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Processing Deduction...</span>
                        </>
                      ) : (
                        <span>Deduct From Certificate</span>
                      )}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* CANCEL CONFIRMATION OVERLAY MODAL */}
      {cancelConfirmCode && (
        <div className="fixed inset-0 bg-charcoal/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white border-2 border-red-200 rounded-sm w-full max-w-md p-6 space-y-4 shadow-xl">
            <div className="flex items-center gap-3 text-red-600">
              <span className="p-2 bg-red-50 rounded-full border border-red-100">
                <X className="w-6 h-6" />
              </span>
              <div>
                <h3 className="font-serif text-lg font-semibold text-charcoal">Revoke / Cancel Certificate</h3>
                <p className="text-xs text-charcoal-light font-sans">This action is irreversible and zero-outs all balance!</p>
              </div>
            </div>

            <div className="bg-amber-50/50 border border-amber-200/50 rounded-xs p-3.5 space-y-1">
              <p className="text-xs text-amber-800 font-sans font-medium">Selected Certificate:</p>
              <p className="font-mono text-sm font-bold text-charcoal-dark tracking-widest bg-white py-1 px-2 border border-rose/10 rounded-xs select-all text-center">
                {cancelConfirmCode}
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] uppercase tracking-wider text-charcoal-light font-semibold font-sans block">
                Type Authorized Passcode (CANCEL_CONFIRM) *
              </label>
              <input
                type="password"
                required
                value={cancelConfirmPassword}
                onChange={(e) => setCancelConfirmPassword(e.target.value)}
                placeholder="Enter cancellation key"
                className="w-full px-3 py-2 text-sm border-2 border-red-200 focus:border-red-500 rounded-xs bg-cream focus:outline-hidden font-sans placeholder:opacity-50 text-center"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setCancelConfirmCode(null);
                  setCancelConfirmPassword('');
                }}
                className="w-full py-2 bg-cream hover:bg-cream-dark border border-cream-dark/40 text-charcoal-light hover:text-charcoal text-xs uppercase tracking-wider font-semibold rounded-xs font-sans transition-colors cursor-pointer"
              >
                Back / Dismiss
              </button>
              <button
                type="button"
                onClick={() => handleCancelConfirm(cancelConfirmCode)}
                className="w-full py-2 bg-red-600 hover:bg-red-700 text-white text-xs uppercase tracking-wider font-semibold rounded-xs font-sans transition-colors shadow-xs cursor-pointer"
              >
                Confirm Revocation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST SYSTEM PORTAL */}
      {toast && (
        <div className="fixed bottom-5 right-5 space-y-2 z-50">
          <div className={`p-4 rounded-sm shadow-md border flex items-center gap-3 min-w-[280px] max-w-sm ${
            toast.type === 'success'
              ? 'bg-green-50 border-green-200 text-green-900'
              : toast.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-900'
              : 'bg-blue-50 border-blue-200 text-blue-900'
          }`}>
            <span className={`p-1 rounded-full border ${
              toast.type === 'success'
                ? 'bg-green-100 border-green-200 text-green-600'
                : toast.type === 'error'
                ? 'bg-red-100 border-red-200 text-red-600'
                : 'bg-blue-100 border-blue-250 text-blue-600'
            }`}>
              {toast.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <X className="w-4 h-4" />}
            </span>
            <div className="flex-1">
              <p className="text-xs font-sans font-medium">{toast.message}</p>
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              className="text-charcoal-light/50 hover:text-charcoal cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
