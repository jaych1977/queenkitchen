import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import LoginScreen from './src/screens/LoginScreen';
import BuyerHomeScreen from './src/screens/BuyerHomeScreen';
import SellerHomeScreen from './src/screens/SellerHomeScreen';

const Stack = createStackNavigator();

const AuthStack = () => (
  <Stack.Navigator
    screenOptions={{
      headerShown: false,
    }}
  >
    <Stack.Screen name="Login" component={LoginScreen} />
  </Stack.Navigator>
);

const BuyerStack = () => (
  <Stack.Navigator>
    <Stack.Screen
      name="BuyerHome"
      component={BuyerHomeScreen}
      options={{ title: 'Queen Kitchen' }}
    />
  </Stack.Navigator>
);

const SellerStack = () => (
  <Stack.Navigator>
    <Stack.Screen
      name="SellerHome"
      component={SellerHomeScreen}
      options={{ title: 'Seller Dashboard' }}
    />
  </Stack.Navigator>
);

const RootNavigator = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return null;
  }

  return (
    <NavigationContainer>
      {!user ? (
        <AuthStack />
      ) : user.role === 'seller' ? (
        <SellerStack />
      ) : (
        <BuyerStack />
      )}
    </NavigationContainer>
  );
};

const App = () => {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
};

export default App;
