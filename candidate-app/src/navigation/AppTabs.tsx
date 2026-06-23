import React from 'react';
import { Animated, TouchableOpacity } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { getFocusedRouteNameFromRoute, useIsFocused, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

import DiscoverScreen from '@/screens/discover/DiscoverScreen';
import DiscoverFeedScreen from '@/screens/discover/DiscoverFeedScreen';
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

/** Routes inside the DiscoverFeed native-stack */
export type DiscoverFeedStackParamList = {
  DiscoverFeed: undefined;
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

/** Routes inside the Profile native-stack. */
export type ProfileStackParamList = {
  Profile: undefined;
  Favorites: undefined;
  Wishlist: undefined;
  History: undefined;
  GameDetail: { slugOrId: string };
  VideoPlayer: { videoId: string };
};

/** The bottom-tab routes that make up the authenticated app shell. */
export type AppTabsParamList = {
  HomeTab: undefined;
  CatalogTab: undefined;
  DiscoverTab: undefined;
  ProfileTab: undefined;
};

const DiscoverStack = createNativeStackNavigator<DiscoverStackParamList>();
const CatalogStack = createNativeStackNavigator<CatalogStackParamList>();

/** Custom right-to-left back button component */
function RtlBackButton(): React.ReactElement | null {
  const navigation = useNavigation();
  if (!navigation.canGoBack()) {
    return null;
  }
  return (
    <TouchableOpacity
      onPress={() => navigation.goBack()}
      style={{
        paddingHorizontal: 16,
        paddingVertical: 8,
        justifyContent: 'center',
        alignItems: 'center',
      }}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel="بازگشت"
    >
      <Ionicons
        name="arrow-back"
        size={22}
        color={theme.colors.textPrimary}
        style={{ transform: [{ rotate: '180deg' }] }}
      />
    </TouchableOpacity>
  );
}

const headerStyleOptions = {
  headerStyle: {
    backgroundColor: theme.colors.background,
  },
  headerTintColor: theme.colors.textPrimary,
  headerTitleStyle: {
    fontWeight: theme.typography.weights.bold,
  },
  headerShadowVisible: false,
  headerTitleAlign: 'center' as const,
  headerBackVisible: false,
  headerRight: () => <RtlBackButton />,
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
        options={{ headerShown: false }}
      />
    </DiscoverStack.Navigator>
  );
}

const DiscoverFeedStack = createNativeStackNavigator<DiscoverFeedStackParamList>();

function DiscoverFeedNavigator(): React.ReactElement {
  return (
    <DiscoverFeedStack.Navigator
      initialRouteName="DiscoverFeed"
      screenOptions={headerStyleOptions}
    >
      <DiscoverFeedStack.Screen
        name="DiscoverFeed"
        component={DiscoverFeedScreen}
        options={{ headerShown: false }}
      />
      <DiscoverFeedStack.Screen
        name="GameDetail"
        component={GameDetailScreen}
        options={{ title: 'جزئیات بازی' }}
      />
      <DiscoverFeedStack.Screen
        name="VideoPlayer"
        component={VideoPlayerScreen}
        options={{ headerShown: false }}
      />
    </DiscoverFeedStack.Navigator>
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
        options={{ headerShown: false }}
      />
    </CatalogStack.Navigator>
  );
}

const ProfileStack = createNativeStackNavigator<ProfileStackParamList>();

function ProfileNavigator(): React.ReactElement {
  return (
    <ProfileStack.Navigator
      initialRouteName="Profile"
      screenOptions={headerStyleOptions}
    >
      <ProfileStack.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ headerShown: false }}
      />
      <ProfileStack.Screen
        name="Favorites"
        component={FavoritesScreen}
        options={{ title: 'علاقه‌مندی‌ها', headerShown: false }}
      />
      <ProfileStack.Screen
        name="Wishlist"
        component={WishlistScreen}
        options={{ title: 'لیست خرید', headerShown: false }}
      />
      <ProfileStack.Screen
        name="History"
        component={WatchHistoryScreen}
        options={{ title: 'تاریخچه تماشا', headerShown: false }}
      />
      <ProfileStack.Screen
        name="GameDetail"
        component={GameDetailScreen}
        options={{ title: 'جزئیات بازی' }}
      />
      <ProfileStack.Screen
        name="VideoPlayer"
        component={VideoPlayerScreen}
        options={{ headerShown: false }}
      />
    </ProfileStack.Navigator>
  );
}

const Tab = createBottomTabNavigator<AppTabsParamList>();

/**
 * Returns `true` when the focused child route inside a stack navigator is the
 * full-screen `VideoPlayer` — used to hide the bottom tab bar for an immersive
 * theater-mode experience.
 */
function isVideoPlayerRoute(route: { name: string; params?: object; key?: string }): boolean {
  const focusedRoute = getFocusedRouteNameFromRoute(route);
  return focusedRoute === 'VideoPlayer';
}

function AnimatedTabWrapper({ children }: { children: React.ReactNode }): React.ReactElement {
  const isFocused = useIsFocused();
  const animatedValue = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(animatedValue, {
      toValue: isFocused ? 1 : 0,
      duration: 400,
      useNativeDriver: true,
    }).start();
  }, [isFocused]);

  const scale = animatedValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0.99, 1],
  });

  return (
    <Animated.View style={{ flex: 1, opacity: animatedValue, transform: [{ scale }] }}>
      {children}
    </Animated.View>
  );
}

export function AppTabs(): React.ReactElement {
  return (
    <Tab.Navigator
      initialRouteName="HomeTab"
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'play';

          if (route.name === 'HomeTab') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'CatalogTab') {
            iconName = focused ? 'grid' : 'grid-outline';
          } else if (route.name === 'DiscoverTab') {
            iconName = focused ? 'play-circle' : 'play-circle-outline';
          } else if (route.name === 'ProfileTab') {
            iconName = focused ? 'person' : 'person-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: '#8E8E93',
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: '#E5E5EA',
          borderTopWidth: 0.5,
          paddingBottom: 6,
          paddingTop: 6,
          height: 60,
          display: isVideoPlayerRoute(route) ? 'none' : 'flex',
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: theme.typography.weights.medium,
        },
        ...headerStyleOptions,
      })}
    >
      <Tab.Screen
        name="ProfileTab"
        options={{ title: 'پروفایل', headerShown: false }}
      >
        {() => (
          <AnimatedTabWrapper>
            <ProfileNavigator />
          </AnimatedTabWrapper>
        )}
      </Tab.Screen>
      <Tab.Screen
        name="DiscoverTab"
        options={{ title: 'ویدیوها', headerShown: false }}
      >
        {() => (
          <AnimatedTabWrapper>
            <DiscoverFeedNavigator />
          </AnimatedTabWrapper>
        )}
      </Tab.Screen>
      <Tab.Screen
        name="CatalogTab"
        options={{ title: 'کاتالوگ', headerShown: false }}
      >
        {() => (
          <AnimatedTabWrapper>
            <CatalogNavigator />
          </AnimatedTabWrapper>
        )}
      </Tab.Screen>
      <Tab.Screen
        name="HomeTab"
        options={{ title: 'خانه', headerShown: false }}
      >
        {() => (
          <AnimatedTabWrapper>
            <DiscoverNavigator />
          </AnimatedTabWrapper>
        )}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

export default AppTabs;
