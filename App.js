import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import Login from './screens/Login';
import ShopManagement from './screens/ShopManagement';
import StockManagement from './screens/StockManagement';
import SupplierManagement from './screens/SupplierManagement'; 
import { saveParts } from './screens/storage'; 
import AsyncStorage from '@react-native-async-storage/async-storage';

const Stack = createStackNavigator();

const clearAll = async () => { 
  try { 
    await AsyncStorage.clear(); 
    console.log('All data cleared'); 
  } catch (error) { 
    console.error('Error clearing storage:', error); 
  } 
};

export default function App() {
useEffect(() => {
  const seedParts = [
    { id: "1", name: "Car Chassis", type: "Large components", qty: 4, image: "IMG1"},
    { id: "2", name: "Car Door(out side)", type: "Large components", qty: 10, image: "IMG2" },
    { id: "3", name: "Car Door(in side)", type: "Large components", qty: 6, image: "IMG3" },
    { id: "4", name: "Car Hood", type: "Large components", qty: 14, image: "IMG4" },
    { id: "5", name: "Car Insurance Cover", type: "Large components", qty: 8, image: "IMG5" },
    { id: "6", name: "Radiator Grille", type: "Precision components", qty: 10, image: "IMG6" },
    { id: "7", name: "Engine Spare", type: "Precision components", qty: 21, image: "IMG7" },
    { id: "8", name: "Shaft", type: "Precision components", qty: 3, image: "IMG8" },
    { id: "9", name: "Drive Plate", type: "Precision components", qty: 17, image: "IMG9" },
    { id: "10", name: "Engine", type: "Precision components", qty: 24, image: "IMG10" },
    { id: "11", name: "LED", type: "Light components", qty: 6, image: "IMG11" },
    { id: "12", name: "Combination Lamp", type: "Light components", qty: 34, image: "IMG12" },
    { id: "13", name: "Head Lamp", type: "Light components", qty: 24, image: "IMG13" },
    { id: "14", name: "Door Lamp", type: "Light components", qty: 36, image: "IMG14" },
    { id: "15", name: "License Lamp", type: "Light components", qty: 45, image: "IMG15" },
    { id: "16", name: "Centre Panel", type: "Accessories", qty: 14, image: "IMG16" },
    { id: "17", name: "USB Plug", type: "Accessories", qty: 53, image: "IMG17" },
    { id: "18", name: "Car Jacket", type: "Accessories", qty: 32, image: "IMG18" },
    { id: "19", name: "Wireless Charging", type: "Accessories", qty: 21, image: "IMG19" },
    { id: "20", name: "Phone Holder", type: "Accessories", qty: 15, image: "IMG20" },
  ];
  //clearAll(); //if need to clear data, add this line
  saveParts(seedParts); 
}, []);



  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Login">
        <Stack.Screen name="Login" component={Login} />
        <Stack.Screen name="ShopManagement" component={ShopManagement} />
        <Stack.Screen name="StockManagement" component={StockManagement} />
        <Stack.Screen name="supplierManagement" component={SupplierManagement} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
