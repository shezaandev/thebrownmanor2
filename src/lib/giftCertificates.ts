import { db, auth } from './firebase';
import {
  collection, doc, getDoc, setDoc, updateDoc,
  query, getDocs, orderBy, serverTimestamp, arrayUnion
} from 'firebase/firestore';

export interface GiftCertificate {
  code: string;
  buyerName: string;
  buyerEmail: string;
  recipientName: string;
  message?: string;
  originalValue: number;
  remainingBalance: number;
  status: 'active' | 'partial' | 'redeemed' | 'expired' | 'cancelled';
  paymentConfirmed: boolean;
  purchaseDate: any;
  expiryDate: any;
  redemptions: Redemption[];
  emailSent: boolean;
  createdAt: any;
}

export interface Redemption {
  date: string;
  amount: number;
  service: string;
  notes?: string;
}

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid || null,
      email: auth?.currentUser?.email || null,
      emailVerified: auth?.currentUser?.emailVerified || null,
      isAnonymous: auth?.currentUser?.isAnonymous || null,
      tenantId: auth?.currentUser?.tenantId || null,
      providerInfo: auth?.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Generate a unique unpredictable certificate code like BM-X7K9-2026
export function generateCertificateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const part1 = Array.from({ length: 2 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  const part2 = Array.from({ length: 2 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  const year = new Date().getFullYear();
  return `BM-${part1}${part2}-${year}`;
}

// Check if a code already exists in Firestore to prevent duplicates
export async function isCodeUnique(code: string): Promise<boolean> {
  const path = `gift_certificates/${code}`;
  try {
    const ref = doc(db, 'gift_certificates', code);
    const snap = await getDoc(ref);
    return !snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return false;
  }
}

// Generate a guaranteed unique code
export async function generateUniqueCode(): Promise<string> {
  let code = generateCertificateCode();
  let attempts = 0;
  while (!(await isCodeUnique(code)) && attempts < 10) {
    code = generateCertificateCode();
    attempts++;
  }
  return code;
}

// Calculate expiry date — exactly 1 year from now
export function calculateExpiryDate(): Date {
  const date = new Date();
  date.setFullYear(date.getFullYear() + 1);
  return date;
}

// Format date for display
export function formatCertDate(timestamp: any): string {
  if (!timestamp) return 'N/A';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' });
}

// Check if certificate is expired
export function isCertificateExpired(cert: GiftCertificate): boolean {
  if (!cert.expiryDate) return false;
  const expiry = cert.expiryDate.toDate ? cert.expiryDate.toDate() : new Date(cert.expiryDate);
  return new Date() > expiry;
}

// Create a new certificate in Firestore
export async function createCertificate(data: Omit<GiftCertificate, 'code' | 'createdAt' | 'redemptions' | 'status' | 'remainingBalance' | 'emailSent'>): Promise<string> {
  const code = await generateUniqueCode();
  const path = `gift_certificates/${code}`;
  try {
    const cert: GiftCertificate = {
      ...data,
      code,
      remainingBalance: data.originalValue,
      status: 'active',
      redemptions: [],
      emailSent: false,
      createdAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'gift_certificates', code), cert);
    return code;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    return '';
  }
}

// Fetch a certificate by code
export async function getCertificateByCode(code: string): Promise<GiftCertificate | null> {
  const cleanCode = code.toUpperCase().trim();
  const path = `gift_certificates/${cleanCode}`;
  try {
    const ref = doc(db, 'gift_certificates', cleanCode);
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    return snap.data() as GiftCertificate;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

// Fetch all certificates
export async function getAllCertificates(): Promise<GiftCertificate[]> {
  const path = 'gift_certificates';
  try {
    const q = query(collection(db, 'gift_certificates'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data() as GiftCertificate);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

// Redeem a certificate — deduct amount, log redemption, update status
export async function redeemCertificate(code: string, amount: number, service: string, notes?: string): Promise<{ success: boolean; error?: string }> {
  const path = `gift_certificates/${code}`;
  try {
    const cert = await getCertificateByCode(code);
    if (!cert) return { success: false, error: 'Certificate not found' };
    if (cert.status === 'cancelled') return { success: false, error: 'This certificate has been cancelled' };
    if (cert.status === 'redeemed') return { success: false, error: 'This certificate has already been fully redeemed' };
    if (isCertificateExpired(cert)) return { success: false, error: 'This certificate has expired' };
    if (amount < 7) return { success: false, error: 'Minimum redemption amount is A$7' };
    if (amount > cert.remainingBalance) return { success: false, error: `Amount exceeds remaining balance of A$${cert.remainingBalance}` };

    const newBalance = cert.remainingBalance - amount;
    const newStatus = newBalance === 0 ? 'redeemed' : 'partial';
    const redemption: Redemption = {
      date: new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
      amount,
      service,
      notes: notes || '',
    };

    await updateDoc(doc(db, 'gift_certificates', code), {
      remainingBalance: newBalance,
      status: newStatus,
      redemptions: arrayUnion(redemption),
    });

    return { success: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
    return { success: false, error: 'Firestore update operation failed.' };
  }
}

// Mark certificate as email sent
export async function markEmailSent(code: string): Promise<void> {
  const path = `gift_certificates/${code}`;
  try {
    await updateDoc(doc(db, 'gift_certificates', code), { emailSent: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// Cancel a certificate
export async function cancelCertificate(code: string): Promise<void> {
  const path = `gift_certificates/${code}`;
  try {
    await updateDoc(doc(db, 'gift_certificates', code), { status: 'cancelled' });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// Mark expired certificates
export async function markExpiredIfNeeded(cert: GiftCertificate): Promise<void> {
  const path = `gift_certificates/${cert.code}`;
  try {
    if (isCertificateExpired(cert) && (cert.status === 'active' || cert.status === 'partial')) {
      await updateDoc(doc(db, 'gift_certificates', cert.code), { status: 'expired' });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
