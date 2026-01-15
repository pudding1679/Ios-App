import React, { useState, useCallback } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  View,
  Text,
  FlatList,
  Alert,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Pressable,
  SafeAreaView,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { loadSupplierOrders, acceptSupplierOrder } from './storage';

function DeliveryOrder() {
  const [supplierOrders, setSupplierOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const fetchSupplierOrders = async () => {
    try {
      const list = await loadSupplierOrders();
      setSupplierOrders(list || []);
    } catch (e) {
      console.error('Failed to load supplier orders', e);
      setSupplierOrders([]);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchSupplierOrders();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchSupplierOrders();
    setRefreshing(false);
  };

  const handleAcceptSupplier = async (supplierOrderId) => {
    setLoading(true);
    try {
      await acceptSupplierOrder(supplierOrderId);
      Alert.alert('Received', 'Stock updated. The customer order is receivedS.');
      await fetchSupplierOrders();
    } catch (e) {
      Alert.alert('Error', e?.message || 'Failed to receive supplier order');
    } finally {
      setLoading(false);
    }
  };

  const renderItem = ({ item }) => {
    const isActionable = item.status !== 'Received' && item.status !== 'Complete';
    return (
      <View style={styles.card}>
        <View style={styles.cardLeft}>
          <Text style={styles.partTitle}>{item.partName || item.partId}</Text>
          <Text style={styles.metaText}>{item.id} • {item.createdAt}</Text>
          <Text style={styles.qtyText}>Qty: <Text style={styles.qtyValue}>{item.qty}</Text> • Status: <Text style={styles.statusText}>{item.status}</Text></Text>
          {item.originalOrderId ? <Text style={styles.linkText}>Linked order: {item.originalOrderId}</Text> : null}
        </View>

        <View style={styles.cardRight}>
          {isActionable ? (
            <Pressable
              style={({ pressed }) => [styles.receiveButton, pressed && styles.buttonPressed]}
              onPress={() => {
                Alert.alert(
                  'Confirm receive',
                  `Mark supplier order ${item.id} as received?`,
                  [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'OK', onPress: () => handleAcceptSupplier(item.id) }
                  ]
                );
              }}
              disabled={loading}
            >
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.receiveButtonText}>Receive</Text>}
            </Pressable>
          ) : (
            <View style={[styles.badge, item.status === 'Complete' ? styles.badgeComplete : styles.badgeReceived]}>
              <Text style={styles.badgeText}>{item.status === 'Complete' ? 'Complete' : 'Received'}</Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.headerTitle}>Supplier Orders</Text>
        <Text style={styles.headerSub}>Manage incoming order</Text>
      </View>

      <FlatList
        data={supplierOrders}
        keyExtractor={(i) => i.id}
        renderItem={renderItem}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={<Text style={styles.emptyText}>No supplier orders.</Text>}
        contentContainerStyle={{ paddingBottom: 24 }}
      />
    </SafeAreaView>
  );
}

const Tab = createBottomTabNavigator();

export default function SupplierManagement() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Delivery order" component={DeliveryOrder} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8', padding: 12 },
  headerRow: { marginBottom: 12 },
  headerTitle: { fontSize: 22, fontWeight: '700', color: '#0f1724' },
  headerSub: { color: '#6b7280', marginTop: 2 },

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    marginBottom: 12,
    borderRadius: 12,
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  cardLeft: { flex: 1 },
  cardRight: { marginLeft: 12, alignItems: 'flex-end' },

  partTitle: { fontSize: 16, fontWeight: '700', color: '#0b1220' },
  metaText: { color: '#6b7280', marginTop: 4 },
  qtyText: { marginTop: 8, color: '#374151' },
  qtyValue: { fontWeight: '700' },
  statusText: { fontWeight: '700' },
  linkText: { marginTop: 6, color: '#475569' },

  receiveButton: {
    backgroundColor: '#0ea5a4',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    minWidth: 88,
    alignItems: 'center',
  },
  receiveButtonText: { color: '#fff', fontWeight: '700' },
  buttonPressed: { opacity: 0.85 },

  badge: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 999,
  },
  badgeReceived: { backgroundColor: '#ecfdf5' },
  badgeComplete: { backgroundColor: '#eef2ff' },
  badgeText: { color: '#065f46', fontWeight: '700' },

  emptyText: { textAlign: 'center', marginTop: 28, color: '#6b7280' },
});
