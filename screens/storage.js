import AsyncStorage from '@react-native-async-storage/async-storage';

const PARTS_KEY = 'CAR_PARTS';
const ORDERS_KEY = 'CAR_ORDERS';
const SUPPLIER_ORDERS_KEY = 'CAR_SUPPLIER_ORDERS';

const formatHKTime = (date) => {
  return new Date(date).toLocaleString('en-CA', {
    timeZone: 'Asia/Hong_Kong',
    hour12: false,
  }).replace(',', '');
};

// -------------------- Parts helpers --------------------
export const saveParts = async (parts) => {
  try {
    const formattedParts = parts.map(p => ({
      ...p,
      lastUpdate: formatHKTime(new Date()),
    }));
    await AsyncStorage.setItem(PARTS_KEY, JSON.stringify(formattedParts));
    return formattedParts;
  } catch (e) {
    console.error('Error saving parts:', e);
    throw e;
  }
};

export const loadParts = async () => {
  try {
    const jsonValue = await AsyncStorage.getItem(PARTS_KEY);
    return jsonValue != null ? JSON.parse(jsonValue) : [];
  } catch (e) {
    console.error('Error loading parts:', e);
    return [];
  }
};

export const updatePartQty = async (id, newQty) => {
  try {
    const parts = await loadParts();
    const updated = parts.map(p =>
      p.id === id ? { ...p, qty: newQty, lastUpdate: formatHKTime(new Date()) } : p
    );
    await saveParts(updated);
    return updated;
  } catch (e) {
    console.error('Error updating qty:', e);
    return [];
  }
};

// -------------------- Orders helpers --------------------
export const saveOrder = async (order) => {
  try {
    const orders = await loadOrders();
    orders.push(order);
    await AsyncStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    return orders;
  } catch (e) {
    console.error('Error saving order:', e);
    return [];
  }
};

export const loadOrders = async () => {
  try {
    const jsonValue = await AsyncStorage.getItem(ORDERS_KEY);
    return jsonValue != null ? JSON.parse(jsonValue) : [];
  } catch (e) {
    console.error('Error loading orders:', e);
    return [];
  }
};

export const updateOrderStatus = async (orderId, newStatus) => {
  try {
    const orders = await loadOrders();
    const updated = orders.map(o => (o.id === orderId ? { ...o, status: newStatus } : o));
    await AsyncStorage.setItem(ORDERS_KEY, JSON.stringify(updated));
    return updated;
  } catch (e) {
    console.error('Error updating order status:', e);
    return [];
  }
};

// -------------------- Supplier orders helpers --------------------
export const saveSupplierOrder = async (supplierOrder) => {
  try {
    const list = await loadSupplierOrders();
    list.push(supplierOrder);
    await AsyncStorage.setItem(SUPPLIER_ORDERS_KEY, JSON.stringify(list));
    return list;
  } catch (e) {
    console.error('Error saving supplier order:', e);
    throw e;
  }
};

export const loadSupplierOrders = async () => {
  try {
    const jsonValue = await AsyncStorage.getItem(SUPPLIER_ORDERS_KEY);
    return jsonValue != null ? JSON.parse(jsonValue) : [];
  } catch (e) {
    console.error('Error loading supplier orders:', e);
    return [];
  }
};

export const updateSupplierOrderStatus = async (supplierOrderId, newStatus) => {
  try {
    const list = await loadSupplierOrders();
    const updated = list.map(o => (o.id === supplierOrderId ? { ...o, status: newStatus } : o));
    await AsyncStorage.setItem(SUPPLIER_ORDERS_KEY, JSON.stringify(updated));
    return updated;
  } catch (e) {
    console.error('Error updating supplier order status:', e);
    throw e;
  }
};

// -------------------- Stock operations --------------------
export const decrementPartQty = async (partIdOrName, amount) => {
  try {
    const parts = await loadParts();
    let idx = parts.findIndex(p => p.id === partIdOrName);
    if (idx === -1) idx = parts.findIndex(p => p.name === partIdOrName || p.id === String(partIdOrName));
    if (idx === -1) throw new Error('Part not found');

    const part = parts[idx];
    const currentQty = Number(part.qty || 0);
    const dec = Number(amount || 0);

    if (currentQty < dec) throw new Error('Insufficient stock');

    const newQty = currentQty - dec;
    parts[idx] = { ...part, qty: newQty, lastUpdate: formatHKTime(new Date()) };
    await saveParts(parts);
    return parts;
  } catch (e) {
    if (e.message === 'Insufficient stock' || e.message === 'Part not found') {
      throw e;
    }
    console.error('Error decrementing part qty:', e);
    throw e;
  }
};


export const incrementPartQty = async (partIdOrName, amount) => {
  try {
    const parts = await loadParts();
    let idx = parts.findIndex(p => p.id === partIdOrName);
    if (idx === -1) idx = parts.findIndex(p => p.name === partIdOrName || p.id === String(partIdOrName));
    if (idx === -1) throw new Error('Part not found');
    const part = parts[idx];
    const currentQty = Number(part.qty || 0);
    const inc = Number(amount || 0);
    const newQty = currentQty + inc;
    parts[idx] = { ...part, qty: newQty, lastUpdate: formatHKTime(new Date()) };
    await saveParts(parts);
    return parts;
  } catch (e) {
    console.error('Error incrementing part qty:', e);
    throw e;
  }
};

// -------------------- Accept order (if not enought create a new supplier order)--------------------
export const acceptOrder = async (orderId) => {
  const orders = await loadOrders();
  const order = orders.find(o => o.id === orderId);
  if (!order) throw new Error('Order not found');

  const qtyToDeduct = Number(order.qty || 0);
  const partId = order.partId || order.partName || null;

  try {
    await decrementPartQty(partId, qtyToDeduct);
    const updatedOrders = orders.map(o =>
      o.id === orderId ? { ...o, status: 'Complete', completedAt: formatHKTime(new Date()) } : o
    );
    await AsyncStorage.setItem(ORDERS_KEY, JSON.stringify(updatedOrders));

    const supplierOrders = await loadSupplierOrders();
    const linked = supplierOrders.find(s => s.originalOrderId === orderId && s.status === 'Received');
    if (linked) {
      const updatedSupplier = supplierOrders.map(s =>
        s.id === linked.id ? { ...s, status: 'Complete', completedAt: formatHKTime(new Date()) } : s
      );
      await AsyncStorage.setItem(SUPPLIER_ORDERS_KEY, JSON.stringify(updatedSupplier));
    }

    return { success: true, orders: updatedOrders, parts: await loadParts() };
  } catch (err) {
    if (err.message === 'Insufficient stock' || err.message === 'Part not found') {
      const supplierOrderId = 'SUP-' + Date.now();
      const supplierOrder = {
        id: supplierOrderId,
        createdAt: formatHKTime(new Date()),
        partId: order.partId || null,
        partName: order.partName || null,
        qty: qtyToDeduct,
        status: 'Pending',
        originalOrderId: orderId,
      };
      await saveSupplierOrder(supplierOrder);
      const updatedOrders = orders.map(o =>
        o.id === orderId ? { ...o, status: 'Waiting', waitingSince: formatHKTime(new Date()) } : o
      );
      await AsyncStorage.setItem(ORDERS_KEY, JSON.stringify(updatedOrders));

      return { success: false, supplierOrder, orders: updatedOrders };
    }
    console.error('acceptOrder unexpected error', err);
    throw err;
  }
};

// -------------------- Accept supplier order (Receive) --------------------
export const acceptSupplierOrder = async (supplierOrderId) => {
  const supplierOrders = await loadSupplierOrders();
  const sOrder = supplierOrders.find(s => s.id === supplierOrderId);
  if (!sOrder) throw new Error('Supplier order not found');
  await incrementPartQty(sOrder.partId || sOrder.partName, Number(sOrder.qty || 0));

  const updatedSupplierOrders = supplierOrders.map(s =>
    s.id === supplierOrderId ? { ...s, status: 'Received', receivedAt: formatHKTime(new Date()) } : s
  );
  await AsyncStorage.setItem(SUPPLIER_ORDERS_KEY, JSON.stringify(updatedSupplierOrders));

  if (sOrder.originalOrderId) {
    const orders = await loadOrders();
    const updatedOrders = orders.map(o =>
      o.id === sOrder.originalOrderId && o.status === 'Waiting'
        ? { ...o, status: 'Processing', readyAt: formatHKTime(new Date()) }
        : o
    );
    await AsyncStorage.setItem(ORDERS_KEY, JSON.stringify(updatedOrders));
  }

  return { supplierOrders: updatedSupplierOrders, parts: await loadParts(), orders: await loadOrders() };
};
