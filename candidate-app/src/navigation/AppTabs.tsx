import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import DiscoverScreen from '@/screens/discover/DiscoverScreen';
import CatalogScreen from '@/screens/catalog/CatalogScreen';
import GameDetailScreen from '@/screens/catalog/GameDetailScreen';
import VideoPlayerScreen from '@/screens/video/VideoPlayerScreen';
import FavoritesScreen from '@/screens/favorites/FavoritesScreen';
import WishlistScreen from '@/screens/favorites/WishlistScreen';
import WatchHistoryScreen from '@/screens/history/WatchHistoryScreen';
import ProfileScreen from '@/screens/profile/ProfileScreen';
import theme from '@/theme/theme';

/** Stack params for Discover tab */
export type DiscoverStackParamList = {
  Discover: undefined;
  GameDetail: { slugOrId: string };
  VideoPlayer: { videoId: string };
};

/**
 * Routes inside the Catalog native-stack. Detail and player are pushed onto
 * this stack so they remain within the Catalog tab.
 */
export type CatalogStackParamList = {
  /** Catalog list — no params. */
  Catalog: undefined;
  /** Game detail — fetched by slug or UUID. */
  GameDetail: { slugOrId: string };
  /** Video player — gated playback for a single video id. */
  VideoPlayer: { videoId: string };
};

/** The bottom-tab routes that make up the authenticated app shell. */
export type AppTabsParamList = {
  DiscoverTab: undefined;
  CatalogTab: undefined;
  FavoritesTab: undefined;
  WishlistTab: undefined;
  HistoryTab: undefined;
  ProfileTab: undefined;
};

const DiscoverStack = createNativeStackNavigator<DiscoverStackParamList>();
const CatalogStack = createNativeStackNavigator<CatalogStackParamList>();

const headerStyleOptions = {
  headerStyle: {
    backgroundColor: theme.colors.background,
  },
  headerTintColor: theme.colors.textPrimary,
  headerTitleStyle: {
    fontWeight: theme.typography.weights.bold,
  },
  headerShadowVisible: false,
};

function DiscoverNavigator(): React.ReactElement {
  return (
    <DiscoverStack.Navigator
      initialRouteName="Discover"
      screenOptions={headerStyleOptions}
    >
      <DiscoverStack.Screen
        name="Discover"
        component={DiscoverScreen}
        options={{ headerShown: false }}
      />
      <DiscoverStack.Screen
        name="GameDetail"
        component={GameDetailScreen}
        options={{ title: 'جزئیات بازی' }}
      />
      <DiscoverStack.Screen
        name="VideoPlayer"
        component={VideoPlayerScreen}
        options={{ title: 'تماشای ویدیو' }}
      />
    </DiscoverStack.Navigator>
  );
}

/** Catalog → GameDetail → VideoPlayer, so detail and player are reachable. */
function CatalogNavigator(): React.ReactElement {
  return (
    <CatalogStack.Navigator
      initialRouteName="Catalog"
      screenOptions={headerStyleOptions}
    >
      <CatalogStack.Screen
        name="Catalog"
        component={CatalogScreen}
        options={{ title: 'فهرست بازی‌ها' }}
      />
      <CatalogStack.Screen
        name="GameDetail"
        component={GameDetailScreen}
        options={{ title: 'جزئیات بازی' }}
      />
      <CatalogStack.Screen
        name="VideoPlayer"
        component={VideoPlayerScreen}
        options={{ title: 'تماشای ویدیو' }}
      />
    </CatalogStack.Navigator>
  );
}

const Tab = createBottomTabNavigator<AppTabsParamList>();

export function AppTabs(): React.ReactElement {
  return (
    <Tab.Navigator
      initialRouteName="DiscoverTab"
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'play';

          if (route.name === 'DiscoverTab') {
            iconName = focused ? 'compass' : 'compass-outline';
          } else if (route.name === 'CatalogTab') {
            iconName = focused ? 'game-controller' : 'game-controller-outline';
          } else if (route.name === 'FavoritesTab') {
            iconName = focused ? 'star' : 'star-outline';
          } else if (route.name === 'WishlistTab') {
            iconName = focused ? 'bookmark' : 'bookmark-outline';
          } else if (route.name === 'HistoryTab') {
            iconName = focused ? 'time' : 'time-outline';
          } else if (route.name === 'ProfileTab') {
            iconName = focused ? 'person' : 'person-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textSecondary,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
          borderTopWidth: 1,
          paddingBottom: 4,
          paddingTop: 4,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: theme.typography.weights.medium,
        },
        ...headerStyleOptions,
      })}
    >
      <Tab.Screen
        name="DiscoverTab"
        component={DiscoverNavigator}
        options={{ title: 'اکتشاف', headerShown: false }}
      />
      <Tab.Screen
        name="CatalogTab"
        component={CatalogNavigator}
        options={{ title: 'کاتالوگ', headerShown: false }}
      />
      <Tab.Screen
        name="FavoritesTab"
        component={FavoritesScreen}
        options={{ title: 'علاقه‌مندی‌ها' }}
      />
      <Tab.Screen
        name="WishlistTab"
        component={WishlistScreen}
        options={{ title: 'لیست خرید' }}
      />
      <Tab.Screen
        name="HistoryTab"
        component={WatchHistoryScreen}
        options={{ title: 'تاریخچه' }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{ title: 'پروفایل' }}
      />
    </Tab.Navigator>
  );
}

export default AppTabs;
