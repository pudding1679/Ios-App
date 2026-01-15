import React, { useEffect, useState, useMemo } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import {
  View,
  Text,
  TextInput,
  Button,
  Image,
  StyleSheet,
  Alert,
  SectionList,
  TouchableOpacity,
  FlatList,
  SafeAreaView,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { loadParts, saveOrder, loadOrders } from './storage';
import { imageMap } from './imageMap';

// Orders list screen
function OrderRecord() {
  const [orders, setOrders] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchOrders = async () => {
    try {
      const stored = await loadOrders();
      setOrders(stored || []);
    } catch (e) {
      console.error('Failed to load orders', e);
      setOrders([]);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      fetchOrders();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchOrders();
    setRefreshing(false);
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.orderCard}
      onPress={() =>
        Alert.alert(
          `Order ${item.id}`,
          `Date: ${item.date}\nPart: ${item.partName}\nQty: ${item.qty}\nManager: ${item.managerName}\nNumber: ${item.managerNumber}\nAddress: ${item.address}\nStatus: ${item.status}`
        )
      }
    >
      {item.partImage && imageMap[item.partImage] ? (
        <Image source={imageMap[item.partImage]} style={styles.orderImage} />
      ) : (
        <View style={styles.orderImagePlaceholder}>
          <Text style={{ fontSize: 12, color: '#666' }}>No image</Text>
        </View>
      )}
      <View style={styles.orderInfo}>
        <Text style={styles.orderPart}>{item.partName || '—'}</Text>
        <Text style={styles.orderMeta}>{item.id} • {item.date}</Text>
        <Text style={styles.orderMeta}>Qty: {item.qty} • Status: <Text style={styles.statusInline}>{item.status}</Text></Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Orders</Text>
        <Text style={styles.subtitle}>Your order record and order status</Text>
      </View>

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

// Create Order screen
function CreateOrder({ navigation }) {
  const [parts, setParts] = useState([]);
  const [selectedType, setSelectedType] = useState('');
  const [selectedPart, setSelectedPart] = useState(null);
  const [managerName, setManagerName] = useState('');
  const [managerNumber, setManagerNumber] = useState('');
  const [address, setAddress] = useState('');
  const [qty, setQty] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchParts = async () => {
      const storedParts = await loadParts();
      setParts(storedParts || []);
    };
    fetchParts();
  }, []);

  const sections = useMemo(() => {
    const map = {};
    parts.forEach(p => {
      if (!map[p.type]) map[p.type] = [];
      map[p.type].push(p);
    });
    return Object.keys(map).map(type => ({
      title: type,
      data: map[type],
    }));
  }, [parts]);

  const handleCreateOrder = async () => {
    if (!selectedType || !selectedPart || !qty) {
      Alert.alert('Missing info', 'Please select type, part, and enter quantity.');
      return;
    }

    const numericQty = Number(qty);
    if (isNaN(numericQty) || numericQty <= 0) {
      Alert.alert('Invalid quantity', 'Please enter a valid positive number for quantity.');
      return;
    }

    setSaving(true);
    try {
      const orderId = 'ORD-' + Date.now();
      const orderDate = new Date().toLocaleString('en-CA', {
        timeZone: 'Asia/Hong_Kong',
        hour12: false,
      }).replace(',', '');

      const order = {
        id: orderId,
        date: orderDate,
        type: selectedType,
        partId: selectedPart?.id,
        partName: selectedPart?.name,
        partImage: selectedPart?.image,
        managerName,
        managerNumber,
        address,
        qty: numericQty,
        status: 'Processing',
      };

      await saveOrder(order);
      Alert.alert('Success', 'Order created successfully!');
      navigation.goBack();
    } catch (e) {
      Alert.alert('Error', e?.message || 'Failed to create order');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Create Order</Text>
      <Text style={styles.label}>Choose Part</Text>

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        renderSectionHeader={({ section: { title } }) => (
          <Text style={styles.sectionHeader}>{title}</Text>
        )}
        renderItem={({ item }) => {
          const isSelected = selectedPart?.id === item.id;
          return (
            <TouchableOpacity
              onPress={() => {
                setSelectedType(item.type);
                setSelectedPart(item);
              }}
              style={[styles.partRow, isSelected && styles.partRowSelected]}
              accessibilityLabel={`Select ${item.name}`}
            >
              {imageMap[item.image] && (
                <Image
                  source={imageMap[item.image]}
                  style={styles.partImage}
                  resizeMode="contain"
                />
              )}
              <View style={styles.partInfo}>
                <Text style={styles.partName}>{item.name}</Text>
                <Text style={styles.partId}>{item.id}</Text>
              </View>
              {isSelected && <Text style={styles.selectedText}>Selected</Text>}
            </TouchableOpacity>
          );
        }}
        style={styles.sectionList}
        contentContainerStyle={{ paddingBottom: 8 }}
      />



      <TextInput
        style={styles.input}
        placeholder="Manager’s Contact Name"
        value={managerName}
        onChangeText={setManagerName}
      />
      <TextInput
        style={styles.input}
        placeholder="Manager’s Contact Number"
        value={managerNumber}
        onChangeText={setManagerNumber}
        keyboardType="phone-pad"
      />
      <TextInput
        style={styles.input}
        placeholder="Delivery Address"
        value={address}
        onChangeText={setAddress}
      />
      <TextInput
        style={styles.input}
        placeholder="Order Quantity"
        value={qty}
        onChangeText={setQty}
        keyboardType="numeric"
      />

      <View style={{ marginTop: 8 }}>
        <Button title={saving ? 'Creating...' : 'Create Order'} onPress={handleCreateOrder} disabled={saving} />
      </View>
    </SafeAreaView>
  );
}

const Tab = createBottomTabNavigator();

export default function ShopManagement() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Order Record" component={OrderRecord} />
      <Tab.Screen name="Create Order" component={CreateOrder} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8', padding: 16 },
  header: { marginBottom: 12 },
  title: { fontSize: 22, fontWeight: '700', color: '#0f1724' },
  subtitle: { color: '#6b7280', marginTop: 2 },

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
  orderInfo: { flex: 1 },
  orderPart: { fontSize: 16, fontWeight: '700' },
  orderMeta: { color: '#6b7280', fontSize: 12, marginTop: 4 },
  statusInline: { fontWeight: '700', color: '#0f1724' },

  label: { fontSize: 14, marginBottom: 6, marginTop: 8, color: '#374151' },
  sectionHeader: { fontWeight: '700', paddingVertical: 8, backgroundColor: '#fff', paddingHorizontal: 6, color: '#0f1724' },
  sectionList: { maxHeight: 260, marginBottom: 8, borderWidth: 1, borderColor: '#eee', borderRadius: 8, backgroundColor: '#fff' },
  partRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderBottomWidth: 1,
    borderColor: '#f0f0f0',
  },
  partRowSelected: { backgroundColor: '#ecfdf5' },
  partImage: { width: 48, height: 48, marginRight: 10 },
  partInfo: { flex: 1 },
  partName: { fontSize: 16 },
  partId: { color: '#666', fontSize: 12 },
  selectedText: { color: '#059669', fontWeight: '700' },

  input: {
    borderWidth: 1,
    borderColor: '#e6e9ee',
    padding: 10,
    marginVertical: 6,
    borderRadius: 8,
    backgroundColor: '#fff',
  },

  emptyText: { textAlign: 'center', marginTop: 28, color: '#6b7280' },
});
