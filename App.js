import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';

import { theme } from './src/theme';
import { useStore } from './src/store';
import ConnectionScreen from './src/screens/ConnectionScreen';
import RosterScreen from './src/screens/RosterScreen';
import CVProgrammingScreen from './src/screens/CVProgrammingScreen';
import TurnoutsScreen from './src/screens/TurnoutsScreen';
import ConsoleScreen from './src/screens/ConsoleScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: theme.colors.background,
    card: theme.colors.surface,
    border: theme.colors.outline,
    text: theme.colors.onSurface,
    primary: theme.colors.primary,
  },
};

function RosterStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.surface },
        headerTintColor: theme.colors.onSurface,
      }}
    >
      <Stack.Screen name="Roster" component={RosterScreen} options={{ title: 'Locomotive Roster' }} />
      <Stack.Screen name="CVProgramming" component={CVProgrammingScreen} options={{ title: 'CV Programming' }} />
    </Stack.Navigator>
  );
}

export default function App() {
  const hydrate = useStore((s) => s.hydrate);

  useEffect(() => { hydrate(); }, []);

  return (
    <SafeAreaProvider>
      <PaperProvider theme={theme}>
        <NavigationContainer theme={navTheme}>
          <StatusBar style="light" />
          <Tab.Navigator
            screenOptions={({ route }) => ({
              headerStyle: { backgroundColor: theme.colors.surface },
              headerTintColor: theme.colors.onSurface,
              tabBarStyle: { backgroundColor: theme.colors.surface, borderTopColor: theme.colors.outline },
              tabBarActiveTintColor: theme.colors.primary,
              tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
              tabBarIcon: ({ color, size }) => {
                const icons = { Connection: 'wifi', Roster: 'train', Turnouts: 'swap-horiz', Console: 'terminal' };
                return <MaterialIcons name={icons[route.name] || 'circle'} size={size} color={color} />;
              },
            })}
          >
            <Tab.Screen name="Connection" component={ConnectionScreen} />
            <Tab.Screen name="Roster" component={RosterStack} options={{ headerShown: false }} />
            <Tab.Screen name="Turnouts" component={TurnoutsScreen} />
            <Tab.Screen name="Console" component={ConsoleScreen} />
          </Tab.Navigator>
        </NavigationContainer>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
