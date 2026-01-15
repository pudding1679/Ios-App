import React, { useEffect, useState, useCallback } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  View,
  Text,
  FlatList,
  Image,
  Button,
  Alert,
  Platform,
  TextInput,
  Modal,
  StyleSheet,
  SafeAreaView,
  RefreshControl,
  ActivityIndicator,
  Pressable,
} from 'react-native';
import { loadParts, updatePartQty, saveParts, loadOrders, acceptOrder } from './storage';
import { imageMap } from './imageMap';
import { useFocusEffect } from '@react-navigation/native';

// Accept shop orders screen
function DeliveryOrder() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fetchOrders = async () => {
    try {
      const stored = await loadOrders();
      setOrders(stored || []);
    } catch {
      setOrders([]);
    }
  };

  useFocusEffect(useCallback(() => { fetchOrders(); }, []));

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchOrders();
    setRefreshing(false);
  };

  const handleAccept = async (orderId) => {
    setLoading(true);
    try {
      const res = await acceptOrder(orderId);
      if (res.success) {
        Alert.alert('Accepted', 'Order marked complete and stock updated.');
      } else {
        Alert.alert('Waiting', 'Insufficient stock. Supplier order created.');
      }
      await fetchOrders();
    } catch (e) {
      Alert.alert('Error', e?.message || 'Failed to accept order');
    } finally {
      setLoading(false);
    }
  };

  const renderItem = ({ item }) => {
    const status = item.status || 'Processing';
    let buttonLabel = 'Accept';
    let buttonDisabled = false;

    if (status === 'Complete') {
      buttonLabel = 'Complete';
      buttonDisabled = true;
    } else if (status === 'Waiting') {
      buttonLabel = 'Waiting';
      buttonDisabled = true;
    } else {
      buttonLabel = 'Accept';
      buttonDisabled = loading;
    }

    return (
      <View style={styles.orderCard}>
        {item.partImage && imageMap[item.partImage] ? (
          <Image source={imageMap[item.partImage]} style={styles.orderImage} />
        ) : (
          <View style={styles.orderImagePlaceholder}><Text style={{ color: '#6b7280' }}>No image</Text></View>
        )}
        <View style={{ flex: 1 }}>
          <Text style={styles.partTitle}>{item.partName || '—'}</Text>
          <Text style={styles.metaText}>{item.id} • {item.date}</Text>
          <Text style={styles.metaText}>Qty: <Text style={{ fontWeight: '700' }}>{item.qty}</Text> • Status: <Text style={{ fontWeight: '700' }}>{item.status}</Text></Text>
        </View>

        <View style={{ marginLeft: 12 }}>
          <Pressable
            style={({ pressed }) => [styles.acceptButton, pressed && styles.buttonPressed, buttonDisabled && styles.buttonDisabled]}
            onPress={() => {
              if (buttonDisabled) return;
              Alert.alert(
                'Confirm',
                `Accept order ${item.id}?`,
                [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'OK', onPress: () => handleAccept(item.id) }
                ]
              );
            }}
            disabled={buttonDisabled}
          >
            {loading && !buttonDisabled ? <ActivityIndicator color="#fff" /> : <Text style={styles.acceptButtonText}>{buttonLabel}</Text>}
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.headerTitle}>Orders</Text>
      <FlatList
        data={orders}
        keyExtractor={(i) => i.id}
        renderItem={renderItem}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={<Text style={styles.emptyText}>No orders yet.</Text>}
        contentContainerStyle={{ paddingBottom: 20 }}
      />
    </SafeAreaView>
  );
}

// Stock Qty screen
function StockQty() {
  const [parts, setParts] = useState([]);
  const [filterText, setFilterText] = useState('');
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editPart, setEditPart] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchParts = async () => {
    const storedParts = await loadParts();
    setParts(storedParts || []);
  };

  useEffect(() => { fetchParts(); }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchParts();
    setRefreshing(false);
  };

  const handleUpdateQty = async (id) => {
    if (Platform.OS === 'ios') {
      Alert.prompt(
        "Update Quantity",
        "Enter new qty:",
        async (text) => {
          const newQty = parseInt(text, 10);
          if (!isNaN(newQty)) {
            const updated = await updatePartQty(id, newQty);
            setParts(updated);
          }
        }
      );
    } else {
      const p = parts.find(x => x.id === id);
      setEditPart(p);
      setEditModalVisible(true);
    }
  };

  const handleEditSave = async () => {
    if (!editPart) return;
    const updatedParts = parts.map(p => p.id === editPart.id ? editPart : p);
    await saveParts(updatedParts);
    setParts(updatedParts);
    setEditModalVisible(false);
  };

  const filteredParts = parts.filter(p =>
    p.name.toLowerCase().includes(filterText.toLowerCase())
  );

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.headerTitle}>Stock Quantities</Text>

      <TextInput
        style={styles.searchInput}
        placeholder="Filter by part name..."
        value={filterText}
        onChangeText={setFilterText}
      />

      <FlatList
        data={filteredParts}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.partCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {imageMap[item.image] && (
                <Image source={imageMap[item.image]} style={styles.partThumb} resizeMode="contain" />
              )}
              <View style={{ marginLeft: 12, flex: 1 }}>
                <Text style={styles.partName}>{item.name}</Text>
                <Text style={styles.partMeta}>ID: {item.id} • Type: {item.type}</Text>
                <Text style={styles.partMeta}>Qty: <Text style={{ fontWeight: '700' }}>{item.qty}</Text></Text>
                <Text style={styles.partMeta}>Last Update: {item.lastUpdate}</Text>
              </View>
            </View>

            <View style={{ flexDirection: 'row', marginTop: 8 }}>
              <Button title="Update Qty" onPress={() => handleUpdateQty(item.id)} />
              <View style={{ width: 10 }} />
              <Button title="Edit" onPress={() => { setEditPart(item); setEditModalVisible(true); }} />
            </View>
          </View>
        )}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={<Text style={styles.emptyText}>No parts found.</Text>}
        contentContainerStyle={{ paddingBottom: 20 }}
      />

      {/* Edit Modal */}
      <Modal visible={editModalVisible} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit Part</Text>
            {editPart && (
              <>
                <TextInput
                  style={styles.input}
                  value={String(editPart.name)}
                  onChangeText={(t) => setEditPart({ ...editPart, name: t })}
                  placeholder="Part Name"
                />

                <View style={{ height: 12 }} />
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Pressable style={styles.modalButton} onPress={handleEditSave}>
                    <Text style={styles.modalButtonText}>Save</Text>
                  </Pressable>
                  <Pressable style={[styles.modalButton, styles.modalCancel]} onPress={() => setEditModalVisible(false)}>
                    <Text style={[styles.modalButtonText, styles.modalCancelText]}>Cancel</Text>
                  </Pressable>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const Tab = createBottomTabNavigator();

export default function StockManagement() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Delivery order" component={DeliveryOrder} />
      <Tab.Screen name="Stock QTY" component={StockQty} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8', padding: 16 },

  headerTitle: { fontSize: 22, fontWeight: '700', color: '#0f1724', marginBottom: 12 },

  orderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginBottom: 12,
    borderRadius: 12,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  orderImage: { width: 64, height: 64, marginRight: 12, borderRadius: 6 },
  orderImagePlaceholder: {
    width: 64,
    height: 64,
    marginRight: 12,
    borderRadius: 6,
    backgroundColor: '#fafafa',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#eee',
  },
  partTitle: { fontWeight: '700', fontSize: 16, color: '#0b1220' },
  metaText: { color: '#6b7280', marginTop: 4 },

  acceptButton: {
    backgroundColor: '#2563eb',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    minWidth: 84,
    alignItems: 'center',
  },
  acceptButtonText: { color: '#fff', fontWeight: '700' },
  buttonPressed: { opacity: 0.85 },
  buttonDisabled: { backgroundColor: '#c7d2fe' },

  searchInput: {
    borderWidth: 1,
    borderColor: '#e6e9ee',
    padding: 10,
    marginBottom: 12,
    borderRadius: 8,
    backgroundColor: '#fff',
  },

  partCard: {
    padding: 12,
    marginBottom: 12,
    borderRadius: 12,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  partThumb: { width: 80, height: 80, borderRadius: 6 },
  partName: { fontSize: 16, fontWeight: '700' },
  partMeta: { color: '#6b7280', marginTop: 4 },

  emptyText: { textAlign: 'center', marginTop: 28, color: '#6b7280' },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10,12,16,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 520,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 18,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 12, textAlign: 'center' },
  input: {
    borderWidth: 1,
    borderColor: '#e6e9ee',
    padding: 10,
    marginVertical: 6,
    borderRadius: 8,
    backgroundColor: '#fff',
  },
  modalButton: {
    flex: 1,
    backgroundColor: '#0ea5a4',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 6,
  },
  modalButtonText: { color: '#fff', fontWeight: '700' },
  modalCancel: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e6e9ee' },
  modalCancelText: { color: '#374151' },
});
