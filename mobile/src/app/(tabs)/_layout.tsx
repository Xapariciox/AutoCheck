import React from 'react';
import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { MainTabBar, TABS } from '../../features/shell/MainTabBar';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={({ state, navigateToTab }) => (
        <MainTabBar
          current={state.routes[state.index].name}
          onSelect={(name) => {
            const route = state.routes.find((item) => item.name === name);
            if (route) navigateToTab(route.key);
          }}
          onAdd={() => router.push('/add-vehicle')}
        />
      )}
    >
      {TABS.map(({ name, label }) => (
        <Tabs.Screen key={name} name={name} options={{ title: label }} />
      ))}
    </Tabs>
  );
}
