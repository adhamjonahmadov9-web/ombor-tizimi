import { 
  collection, 
  addDoc, 
  updateDoc, 
  doc, 
  onSnapshot, 
  query, 
  orderBy, 
  serverTimestamp,
  increment,
  where,
  deleteDoc,
  setDoc
} from 'firebase/firestore';
import { db, auth } from './firebase';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export const subscribeToProducts = (userId: string, callback: (products: any[]) => void) => {
  const q = query(collection(db, 'products'), where('ownerId', '==', userId));
  return onSnapshot(q, (snapshot) => {
    const products = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    }));
    // JS-based sorting to avoid requiring Firestore composite indexes
    products.sort((a: any, b: any) => {
      const timeA = a.createdAt?.seconds || 0;
      const timeB = b.createdAt?.seconds || 0;
      return timeB - timeA;
    });
    callback(products);
  }, (error) => {
    handleFirestoreError(error, OperationType.LIST, 'products');
  });
};

export const addProduct = async (product: any) => {
  try {
    const userId = auth.currentUser?.uid;
    if (!userId) {
      throw new Error('User is not authenticated');
    }
    const docRef = await addDoc(collection(db, 'products'), {
      ...product,
      ownerId: userId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      status: 'active',
      lastOperatorEmail: auth.currentUser?.email || 'unknown'
    });

    // Record initial stock as "kirim"
    await logTransaction({
      productId: docRef.id,
      productName: product.name,
      productCategory: product.category,
      type: 'kirim',
      quantity: product.quantity,
      price: product.price || 0,
      discount: 0,
      totalAmount: (product.price || 0) * product.quantity,
      ownerId: userId
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'products');
  }
};

export const logTransaction = async (tx: any) => {
  try {
    const userId = auth.currentUser?.uid;
    if (!userId) {
      throw new Error('User is not authenticated');
    }
    const docRef = await addDoc(collection(db, 'transactions'), {
      ...tx,
      ownerId: userId,
      createdAt: serverTimestamp(),
      operatorEmail: auth.currentUser?.email || 'unknown'
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'transactions');
  }
};

export const subscribeToTransactions = (userId: string, callback: (txs: any[]) => void) => {
  const q = query(collection(db, 'transactions'), where('ownerId', '==', userId));
  return onSnapshot(q, (snapshot) => {
    const txs = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    }));
    // JS-based sorting to avoid requiring Firestore composite indexes
    txs.sort((a: any, b: any) => {
      const timeA = a.createdAt?.seconds || 0;
      const timeB = b.createdAt?.seconds || 0;
      return timeB - timeA;
    });
    callback(txs);
  }, (error) => {
    handleFirestoreError(error, OperationType.LIST, 'transactions');
  });
};

export const recordSaleOrStock = async (id: string, name: string, category: string, type: 'kirim' | 'chiqim', quantity: number, unitPrice: number, discount: number = 0) => {
  try {
    const userId = auth.currentUser?.uid;
    if (!userId) {
      throw new Error('User is not authenticated');
    }
    const productRef = doc(db, 'products', id);
    const amount = type === 'kirim' ? quantity : -quantity;
    
    // In a production app, we'd use a transaction or increment()
    // For this build, we use the simple update approach
    await updateDoc(productRef, {
      quantity: increment(amount),
      updatedAt: serverTimestamp(),
      lastOperatorEmail: auth.currentUser?.email || 'unknown'
    });

    const txDetails = {
      productId: id,
      productName: name,
      productCategory: category,
      type,
      quantity,
      price: unitPrice,
      discount,
      totalAmount: (unitPrice * quantity) - discount,
      ownerId: userId,
      operatorEmail: auth.currentUser?.email || 'unknown',
      createdAt: new Date()
    };

    const docId = await logTransaction(txDetails);
    return { ...txDetails, id: docId || Math.random().toString(36).substr(2, 9) };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${id}`);
  }
};

export const deleteProductPermanently = async (id: string) => {
  try {
    const productRef = doc(db, 'products', id);
    await deleteDoc(productRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${id}`);
  }
};

export const updateProductStatus = async (id: string, status: 'active' | 'deleted') => {
  try {
    const productRef = doc(db, 'products', id);
    await updateDoc(productRef, {
      status,
      updatedAt: serverTimestamp(),
      lastOperatorEmail: auth.currentUser?.email || 'unknown'
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${id}`);
  }
};

export const updateProductMinLimit = async (id: string, minLimit: number) => {
  try {
    const productRef = doc(db, 'products', id);
    await updateDoc(productRef, {
      minLimit: Number(minLimit) || 0,
      updatedAt: serverTimestamp(),
      lastOperatorEmail: auth.currentUser?.email || 'unknown'
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${id}`);
  }
};

export const adjustStock = async (id: string, amount: number) => {
  try {
    const productRef = doc(db, 'products', id);
    // Note: In real app use increment(), but for simplicity with our data structure:
    await updateDoc(productRef, {
      quantity: amount,
      updatedAt: serverTimestamp(),
      lastOperatorEmail: auth.currentUser?.email || 'unknown'
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${id}`);
  }
};

export const updateProductQuantity = async (id: string, amount: number) => {
  try {
    const productRef = doc(db, 'products', id);
    await updateDoc(productRef, {
      quantity: increment(amount),
      updatedAt: serverTimestamp(),
      lastOperatorEmail: auth.currentUser?.email || 'unknown'
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${id}`);
  }
};

export const bindBarcodeToProduct = async (id: string, barcode: string) => {
  try {
    const productRef = doc(db, 'products', id);
    await updateDoc(productRef, {
      barcode,
      updatedAt: serverTimestamp(),
      lastOperatorEmail: auth.currentUser?.email || 'unknown'
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${id}`);
  }
};

export const deleteTransaction = async (id: string) => {
  try {
    const txRef = doc(db, 'transactions', id);
    await deleteDoc(txRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `transactions/${id}`);
  }
};

export const clearAllTransactions = async (txs: any[]) => {
  try {
    for (const tx of txs) {
      await deleteDoc(doc(db, 'transactions', tx.id));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `transactions`);
  }
};

export const subscribeToUserSettings = (userId: string, callback: (settings: any) => void) => {
  const settingsRef = doc(db, 'settings', userId);
  return onSnapshot(settingsRef, (snapshot) => {
    if (snapshot.exists()) {
      callback(snapshot.data());
    } else {
      callback(null);
    }
  }, (error) => {
    console.warn("Settings fetch failed or does not exist yet:", error);
  });
};

export const updateUsdRateInDb = async (userId: string, rate: number, source: 'api' | 'manual') => {
  try {
    const settingsRef = doc(db, 'settings', userId);
    await setDoc(settingsRef, {
      usdRate: rate,
      usdRateSource: source,
      updatedAt: serverTimestamp()
    }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `settings/${userId}`);
  }
};

export const updateProductImage = async (id: string, imageUrl: string) => {
  try {
    const productRef = doc(db, 'products', id);
    await updateDoc(productRef, {
      imageUrl,
      updatedAt: serverTimestamp(),
      lastOperatorEmail: auth.currentUser?.email || 'unknown'
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${id}`);
  }
};

export const updateProductPrice = async (id: string, price: number) => {
  try {
    const productRef = doc(db, 'products', id);
    await updateDoc(productRef, {
      price: Number(price) || 0,
      updatedAt: serverTimestamp(),
      lastOperatorEmail: auth.currentUser?.email || 'unknown'
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${id}`);
  }
};

export const updateUserRoleInDb = async (userId: string, role: 'admin' | 'user') => {
  try {
    const settingsRef = doc(db, 'settings', userId);
    await setDoc(settingsRef, {
      role,
      updatedAt: serverTimestamp()
    }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `settings/${userId}`);
  }
};

export const updateNotificationSettingsInDb = async (
  userId: string,
  settings: {
    emailEnabled: boolean;
    emailAddress: string;
    smsEnabled: boolean;
    phoneNumber: string;
  }
) => {
  try {
    const settingsRef = doc(db, 'settings', userId);
    await setDoc(settingsRef, {
      notificationPrefs: settings,
      updatedAt: serverTimestamp()
    }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `settings/${userId}`);
  }
};

export const saveNotificationLog = async (
  userId: string,
  log: {
    productId: string;
    productName: string;
    quantity: number;
    minLimit: number;
    type: 'email' | 'sms';
    recipient: string;
    status: 'sent' | 'failed' | 'simulated';
    message: string;
    error?: string;
  }
) => {
  try {
    const logsRef = collection(db, 'notification_logs');
    await addDoc(logsRef, {
      ...log,
      ownerId: userId,
      createdAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'notification_logs');
  }
};

export const subscribeToNotificationLogs = (
  userId: string,
  callback: (logs: any[]) => void
) => {
  const logsRef = collection(db, 'notification_logs');
  const q = query(
    logsRef,
    where('ownerId', '==', userId),
    orderBy('createdAt', 'desc'),
    limit(50)
  );
  return onSnapshot(q, (snapshot) => {
    const logsList = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt ? (doc.data().createdAt as any).toDate().toISOString() : new Date().toISOString()
    }));
    callback(logsList);
  }, (error) => {
    console.warn("Notification logs fetch failed or does not exist yet:", error);
  });
};

export const clearNotificationLogs = async (userId: string, logs: any[]) => {
  try {
    const batchPromises = logs.map(log => {
      const logRef = doc(db, 'notification_logs', log.id);
      return deleteDoc(logRef);
    });
    await Promise.all(batchPromises);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'notification_logs');
  }
};

