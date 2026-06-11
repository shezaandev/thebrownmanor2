/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  collection, onSnapshot, query, orderBy, doc, updateDoc, deleteDoc, serverTimestamp 
} from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { 
  Calendar, Clock, Phone, Mail, Sparkles, Check, X, 
  AlertCircle, RefreshCw, Trash2, CheckCircle2, AlertTriangle, 
  Settings, CalendarDays, ExternalLink, HelpCircle,
  Search, MessageSquare, CheckCircle, XCircle, MessageCircle, Edit2, Download
} from 'lucide-react';

interface Booking {
  id: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  serviceName: string;
  addons?: string;
  date: string;
  startTime: string;
  duration: string;
  totalDuration?: number;
  totalPrice: number;
  notes?: string;
  status: 'confirmed' | 'cancelled';
  calendarSyncStatus: 'synced' | 'pending' | 'failed';
  googleCalendarEventId: string;
  createdAt: any;
}

export default function BookingsSection() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<{ 
    status: string; 
    calendarId: string; 
    appUrl: string;
    apiNeedsEnablement?: boolean;
    apiEnablementUrl?: string;
    apiStatusMessage?: string;
  } | null>(null);
  const [syncingNow, setSyncingNow] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'active' | 'cancelled' | 'sync_failed' | 'today' | 'this_week'>('today');

  // Search
  const [searchQuery, setSearchQuery] = useState('');

  // Inline confirm states — stores the booking id pending destructive action
  const [cancelConfirmId, setCancelConfirmId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteValue, setNoteValue] = useState('');

  // Toast
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Returns today's date as YYYY-MM-DD in local time — safe for comparison with booking.date field
  const getTodayStr = (): string => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  // Returns true if a YYYY-MM-DD date string falls within the current calendar week (Mon–Sun)
  const isThisWeek = (dateStr: string): boolean => {
    try {
      const parts = dateStr.split('-');
      if (parts.length !== 3) return false;
      const bookingDate = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const dayOfWeek = today.getDay(); // 0 = Sunday
      const monday = new Date(today);
      monday.setDate(today.getDate() - ((dayOfWeek + 6) % 7)); // roll back to Monday
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      sunday.setHours(23, 59, 59, 999);
      return bookingDate >= monday && bookingDate <= sunday;
    } catch {
      return false;
    }
  };

  useEffect(() => {
    // 1. Load sync status from the backend Diagnostic API
    fetch('/api/sync-status')
      .then(res => res.json())
      .then(data => setSyncStatus(data))
      .catch(err => console.error('Error fetching sync status:', err));

    // 2. Real-time subscription to the bookings collection
    const bookingsCol = collection(db, 'bookings');
    const q = query(bookingsCol, orderBy('createdAt', 'desc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: Booking[] = [];
      snapshot.forEach(docSnap => {
        const data = docSnap.data();
        list.push({
          id: docSnap.id,
          ...data,
          status: data.status || 'confirmed',
          calendarSyncStatus: data.calendarSyncStatus || 'pending',
          googleCalendarEventId: data.googleCalendarEventId || '',
        } as Booking);
      });
      setBookings(list);
      setLoading(false);
    }, (error) => {
      console.error('Error fetching bookings:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const triggerForceSync = async () => {
    setSyncingNow(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/sync-calendar', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setStatusMessage('Sync complete! Block events updated successfully.');
      } else {
        setStatusMessage(`Sync error: ${data.error}`);
      }
    } catch (e: any) {
      setStatusMessage(`Network error during sync: ${e.message}`);
    } finally {
      setSyncingNow(false);
      setTimeout(() => setStatusMessage(null), 5000);
    }
  };

  const retryBookingSync = async (bookingId: string) => {
    try {
      const bookingRef = doc(db, 'bookings', bookingId);
      await updateDoc(bookingRef, {
        calendarSyncStatus: 'pending',
        // Clear previous event ID to force a fresh creation attempt
        googleCalendarEventId: ''
      });
    } catch (e: any) {
      console.error('Error retrying booking sync:', e);
    }
  };

  const handleCancelBooking = (bookingId: string) => {
    setCancelConfirmId(bookingId);
  };

  const handleCancelConfirm = async () => {
    if (!cancelConfirmId) return;
    try {
      const bookingRef = doc(db, 'bookings', cancelConfirmId);
      await updateDoc(bookingRef, {
        status: 'cancelled',
        calendarSyncStatus: 'pending',
      });
      showToast('Booking cancelled. Google Calendar will update shortly.', 'info');
    } catch (e: any) {
      console.error('Error cancelling booking:', e);
      showToast('Failed to cancel booking. Please try again.', 'error');
    } finally {
      setCancelConfirmId(null);
    }
  };

  const handleDeleteBooking = (bookingId: string) => {
    setDeleteConfirmId(bookingId);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteConfirmId) return;
    try {
      const bookingRef = doc(db, 'bookings', deleteConfirmId);
      await deleteDoc(bookingRef);
      showToast('Booking permanently deleted.', 'info');
    } catch (e: any) {
      console.error('Error deleting booking:', e);
      showToast('Failed to delete booking.', 'error');
    } finally {
      setDeleteConfirmId(null);
    }
  };

  const handleSaveAdminNote = async (bookingId: string) => {
    try {
      await updateDoc(doc(db, 'bookings', bookingId), { adminNotes: noteValue });
      setEditingNoteId(null);
      showToast('Note saved.', 'success');
    } catch (e) {
      showToast('Failed to save note.', 'error');
    }
  };

  const handleExportCSV = () => {
    if (filteredBookings.length === 0) return;
    const rows = filteredBookings.map(b => ({
      'Client Name': b.clientName,
      'Email': b.clientEmail,
      'Phone': b.clientPhone,
      'Service': b.serviceName,
      'Addons': b.addons || '',
      'Date': b.date,
      'Time': b.startTime,
      'Duration': b.duration,
      'Total Price': `A$${b.totalPrice}`,
      'Status': b.status,
      'Calendar Sync': b.calendarSyncStatus,
      'Client Notes': b.notes || '',
      'Admin Notes': (b as any).adminNotes || '',
    }));

    const headers = Object.keys(rows[0]);
    const csv = [
      headers.join(','),
      ...rows.map(row =>
        headers.map(h => `"${String(row[h as keyof typeof row] ?? '').replace(/"/g, '""')}"`).join(',')
      )
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bookings-export-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Filter lists
  const filteredBookings = bookings.filter(b => {
    // Text search — client name, email, or phone
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        b.clientName.toLowerCase().includes(q) ||
        b.clientEmail.toLowerCase().includes(q) ||
        b.clientPhone.toLowerCase().includes(q);
      if (!matchesSearch) return false;
    }

    // Status / time filters
    if (filter === 'active') return b.status === 'confirmed';
    if (filter === 'cancelled') return b.status === 'cancelled';
    if (filter === 'sync_failed') return b.calendarSyncStatus === 'failed';
    if (filter === 'today') return b.date === getTodayStr() && b.status === 'confirmed';
    if (filter === 'this_week') return isThisWeek(b.date) && b.status === 'confirmed';
    return true;
  });

  const formatDate = (dateStr: string) => {
    try {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        const dateObj = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
        return dateObj.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
      }
      return dateStr;
    } catch (e) {
      return dateStr;
    }
  };

  return (
    <div className="space-y-8 animate-fade-in font-sans">
      {/* Toast notification */}
      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-lg shadow-lg border text-sm font-sans max-w-sm flex items-center gap-3 ${
          toast.type === 'success' ? 'bg-green-50 border-green-200 text-green-800' :
          toast.type === 'error' ? 'bg-red-50 border-red-200 text-red-800' :
          'bg-white border-cream-dark/30 text-charcoal'
        }`}>
          {toast.type === 'success' && <CheckCircle className="w-4 h-4 text-green-600 shrink-0" />}
          {toast.type === 'error' && <XCircle className="w-4 h-4 text-red-500 shrink-0" />}
          {toast.type === 'info' && <CalendarDays className="w-4 h-4 text-sage shrink-0" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Cancel booking confirm overlay */}
      {cancelConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/40 backdrop-blur-sm px-4">
          <div className="bg-white border border-cream-dark/20 rounded-xl shadow-xl p-8 max-w-sm w-full space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6 text-amber-500" />
            </div>
            <h3 className="serif text-xl font-semibold text-charcoal">Cancel This Booking?</h3>
            <p className="text-sm text-charcoal/60 font-sans leading-relaxed">
              This booking will be marked as cancelled and the Google Calendar event will be removed automatically. This cannot be undone.
            </p>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCancelConfirmId(null)}
                className="flex-1 py-2.5 border border-cream-dark/40 text-charcoal/60 hover:border-sage hover:text-sage text-xs uppercase tracking-wider font-semibold rounded-lg transition-colors cursor-pointer font-sans"
              >
                Keep It
              </button>
              <button
                type="button"
                onClick={handleCancelConfirm}
                className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-xs uppercase tracking-wider font-semibold rounded-lg transition-colors cursor-pointer font-sans"
              >
                Yes, Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete booking confirm overlay */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/40 backdrop-blur-sm px-4">
          <div className="bg-white border border-cream-dark/20 rounded-xl shadow-xl p-8 max-w-sm w-full space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-red-50 border border-red-200 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6 text-red-500" />
            </div>
            <h3 className="serif text-xl font-semibold text-charcoal">Delete Permanently?</h3>
            <p className="text-sm text-charcoal/60 font-sans leading-relaxed">
              This booking will be permanently removed from the database. If it was synced to Google Calendar, that event will also be deleted. This cannot be undone.
            </p>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="flex-1 py-2.5 border border-cream-dark/40 text-charcoal/60 hover:border-sage hover:text-sage text-xs uppercase tracking-wider font-semibold rounded-lg transition-colors cursor-pointer font-sans"
              >
                Keep It
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                className="flex-1 py-2.5 bg-red-500 hover:bg-red-600 text-white text-xs uppercase tracking-wider font-semibold rounded-lg transition-colors cursor-pointer font-sans"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
      

      {/* 1b. CALENDAR API ENABLEMENT CRITICAL NOTICE BLOCK */}
      {syncStatus?.apiNeedsEnablement && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 sm:p-6 animate-fade-in text-charcoal shadow-3xs space-y-4">
          <div className="flex items-start gap-3.5">
            <div className="p-2.5 bg-amber-100 rounded-lg text-amber-800 shrink-0">
              <AlertTriangle className="w-5 h-5 animate-pulse" />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-semibold text-sm sm:text-md text-amber-900 font-sans">
                Google Calendar API is not activated
              </h3>
              <p className="text-xs text-amber-800/80 leading-relaxed max-w-3xl">
                Confirmed web bookings cannot be automatically synced or updated because the **Google Calendar API** is not enabled in your Google Cloud platform project. 
                Please enable it to complete the two-way integration pipeline.
              </p>
            </div>
          </div>
          
          <div className="flex flex-wrap items-center gap-3 pt-1 pl-12">
            <a
              href={syncStatus.apiEnablementUrl || 'https://console.developers.google.com/apis/library/calendar-json.googleapis.com'}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4.5 py-2 bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs rounded-lg shadow-sm transition-all duration-200"
            >
              <span>Enable Google Calendar API</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            
            <button
              onClick={triggerForceSync}
              disabled={syncingNow}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 font-semibold text-xs rounded-lg transition-all duration-200 cursor-pointer"
            >
              {syncingNow ? 'Verifying...' : 'Verify & Retry Now'}
            </button>
          </div>
        </div>
      )}

      {/* 2. SEARCH + FILTER BAR */}
      <div className="space-y-3 border-b border-cream-dark/20 pb-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          {/* Search input */}
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-charcoal/30" />
            <input
              type="text"
              placeholder="Search by name, email or phone..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-cream-dark/30 rounded-lg bg-white focus:outline-none focus:border-sage transition-colors font-sans text-charcoal placeholder:text-charcoal/30"
            />
          </div>

          <button
            onClick={handleExportCSV}
            disabled={filteredBookings.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-cream-dark/40 text-charcoal text-[11px] font-bold uppercase tracking-wider rounded-lg hover:border-sage hover:text-sage transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0 font-sans"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>

        {/* Filter tabs */}
        <div className="flex flex-wrap items-center gap-1.5 bg-white p-1 rounded-lg border border-cream-dark/15 shadow-3xs w-fit">
          {[
            { key: 'all', label: `All (${bookings.length})` },
            { key: 'today', label: `Today (${bookings.filter(b => b.date === getTodayStr() && b.status === 'confirmed').length})` },
            { key: 'this_week', label: `This Week (${bookings.filter(b => isThisWeek(b.date) && b.status === 'confirmed').length})` },
            { key: 'active', label: `Confirmed (${bookings.filter(b => b.status === 'confirmed').length})` },
            { key: 'cancelled', label: `Cancelled (${bookings.filter(b => b.status === 'cancelled').length})` },
            { key: 'sync_failed', label: `Failed Syncs (${bookings.filter(b => b.calendarSyncStatus === 'failed').length})`, danger: true },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key as any)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium font-sans tracking-wide transition-all cursor-pointer ${
                filter === tab.key
                  ? (tab.danger ? 'bg-red-500 text-white shadow-3xs' : 'bg-sage text-white shadow-3xs')
                  : 'text-charcoal/60 hover:text-charcoal'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3. BOOKINGS CARDS / TABLE GRID */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3 text-sm font-sans font-medium text-charcoal/50 bg-white rounded-xl border border-cream-dark/15">
          <RefreshCw className="w-8 h-8 text-sage animate-spin" />
          <span>Refreshing appointment lists...</span>
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center bg-white rounded-xl border border-cream-dark/15 p-6 space-y-3">
          <Calendar className="w-10 h-10 text-cream-dark" />
          <h3 className="serif text-md font-semibold text-charcoal">No bookings match the filter</h3>
          <p className="text-xs text-charcoal/50 max-w-sm font-sans">
            There are currently no matching booking records logged in the database. When users select a slot, it will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {filteredBookings.map((b) => {
            const isCancelled = b.status === 'cancelled';
            return (
              <div 
                key={b.id} 
                className={`bg-white rounded-xl border ${
                  isCancelled ? 'border-cream-dark/20 opacity-70 bg-cream/10' : 'border-cream-dark/20 hover:border-sage/40 hover:shadow-xs'
                } p-5 sm:p-6 transition-all duration-300 relative flex flex-col justify-between`}
              >
                <div>
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-4 border-b border-cream-dark/15 pb-4 mb-4">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="serif text-md font-semibold text-charcoal">{b.clientName}</span>
                        {isCancelled ? (
                          <span className="px-2 py-0.5 bg-red-100 text-red-700 border border-red-200 text-[10px] font-bold uppercase tracking-wider rounded-xs rounded">
                            Cancelled
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 border border-emerald-200 text-[10px] font-bold uppercase tracking-wider rounded-xs rounded">
                            Confirmed
                          </span>
                        )}
                        {b.notes && b.notes !== 'None' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-cream border border-cream-dark/30 text-charcoal/50 text-[10px] font-sans font-semibold rounded-full uppercase tracking-wider">
                            <MessageSquare className="w-2.5 h-2.5" /> Note
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-mono text-charcoal-light/60 mt-1 block">ID: {b.id.slice(0, 8)}...</span>
                      {b.createdAt && (
                        <span className="text-[10px] text-charcoal/40 font-sans mt-0.5 block">
                          Booked: {b.createdAt.toDate
                            ? b.createdAt.toDate().toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                            : new Date(b.createdAt).toLocaleDateString('en-AU')}
                        </span>
                      )}
                    </div>
                    
                    {/* Sync Status Badge */}
                    <div className="text-right">
                      {b.calendarSyncStatus === 'synced' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-150 rounded-full font-sans text-[10px] font-bold uppercase tracking-wider">
                          <Check className="w-2.5 h-2.5" /> Synced
                        </span>
                      ) : b.calendarSyncStatus === 'pending' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-amber-50 text-amber-700 border border-amber-150 rounded-full font-sans text-[10px] font-bold uppercase tracking-wider animate-pulse">
                          <RefreshCw className="w-2.5 h-2.5 animate-spin" /> Pending
                        </span>
                      ) : (
                        <div className="flex flex-col items-end gap-1">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-full font-sans text-[10px] font-bold uppercase tracking-wider">
                            <AlertCircle className="w-2.5 h-2.5" /> Sync Failed
                          </span>
                          {!isCancelled && (
                            <button
                              onClick={() => retryBookingSync(b.id)}
                              className="text-[10px] font-sans font-bold text-sage hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <RefreshCw className="w-2.5 h-2.5" /> Retry Now
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Booking content details */}
                  <div className="space-y-3.5 mb-6 text-xs text-charcoal/80">
                    <div className="flex items-center gap-2.5">
                      <Sparkles className="w-4 h-4 text-rose shrink-0" />
                      <div>
                        <span className="font-semibold">{b.serviceName}</span>
                        {b.addons && b.addons !== 'None' && (
                          <span className="text-charcoal-light block text-[11px] mt-0.5">Addons: {b.addons}</span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 bg-cream/15 p-3 rounded-lg border border-cream-dark/10">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-sage shrink-0" />
                        <span className="font-medium truncate">{formatDate(b.date)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-sage shrink-0" />
                        <span className="font-medium">{b.startTime} <span className="text-[10px] text-charcoal-light">({b.duration})</span></span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] pt-1">
                      <div className="flex items-center gap-2">
                        <a href={`tel:${b.clientPhone}`} className="flex items-center gap-2 hover:text-sage hover:underline">
                          <Phone className="w-3.5 h-3.5 text-charcoal/40" />
                          <span>{b.clientPhone}</span>
                        </a>
                        <a
                          href={`https://wa.me/${b.clientPhone.replace(/\D/g, '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Message on WhatsApp"
                          className="ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-50 border border-green-200 text-green-700 hover:bg-green-100 transition-colors text-[10px] font-bold uppercase tracking-wide cursor-pointer"
                        >
                          <MessageCircle className="w-3 h-3" />
                          WA
                        </a>
                      </div>
                      <a href={`mailto:${b.clientEmail}`} className="flex items-center gap-2 hover:text-sage hover:underline truncate">
                        <Mail className="w-3.5 h-3.5 text-charcoal/40" />
                        <span className="truncate">{b.clientEmail}</span>
                      </a>
                    </div>

                    {b.notes && b.notes !== 'None' && (
                      <div className="bg-cream-dark/10 p-3 rounded-lg border-l-2 border-cream-dark mt-2">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-charcoal/40 block mb-1">Client Notes:</span>
                        <p className="font-serif italic text-charcoal-light leading-relaxed">{b.notes}</p>
                      </div>
                    )}

                    {/* Admin Internal Notes */}
                    <div className="mt-2 pt-1 border-t border-cream-dark/10">
                      {editingNoteId === b.id ? (
                        <div className="space-y-2">
                          <textarea
                            value={noteValue}
                            onChange={e => setNoteValue(e.target.value)}
                            rows={2}
                            placeholder="Add a private note about this client or appointment…"
                            className="w-full px-3 py-2 text-xs border border-sage/40 rounded-lg bg-sage/5 focus:outline-none focus:border-sage font-sans text-charcoal resize-none"
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleSaveAdminNote(b.id)}
                              className="px-3 py-1.5 bg-sage text-cream text-[10px] font-bold uppercase tracking-wide rounded-md hover:bg-sage-dark transition-colors cursor-pointer"
                            >
                              Save Note
                            </button>
                            <button
                              onClick={() => setEditingNoteId(null)}
                              className="px-3 py-1.5 border border-cream-dark/40 text-charcoal-light text-[10px] font-bold uppercase tracking-wide rounded-md hover:bg-cream transition-colors cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div
                          onClick={() => { setEditingNoteId(b.id); setNoteValue((b as any).adminNotes || ''); }}
                          className="cursor-pointer group flex items-start gap-2 text-[11px] text-charcoal/40 hover:text-sage transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                          <span className="italic font-sans">
                            {(b as any).adminNotes ? (
                              <span className="text-charcoal/60 not-italic">{(b as any).adminNotes}</span>
                            ) : (
                              'Add private note…'
                            )}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Card Footer / Actions panel */}
                <div className="border-t border-cream-dark/15 pt-4 mt-auto flex items-center justify-between gap-3 text-xs bg-cream/5 -mx-5 -mb-5 p-4 rounded-b-xl border-t bg-white">
                  <span className="font-sans font-bold text-sage">Total Cost: A${b.totalPrice}</span>
                  
                  <div className="flex items-center gap-2">
                    {!isCancelled && (
                      <button
                        onClick={() => handleCancelBooking(b.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-rose-600 hover:text-red-750 font-medium tracking-wide bg-red-50 hover:bg-red-100 border border-rose-200 rounded-md transition-all cursor-pointer text-[11px]"
                      >
                        <X className="w-3 h-3" />
                        <span>Cancel Booking</span>
                      </button>
                    )}
                    <button
                      onClick={() => handleDeleteBooking(b.id)}
                      className="p-2 text-charcoal/40 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200 border border-transparent rounded-md transition-all cursor-pointer"
                      title="Delete Permanently"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}
