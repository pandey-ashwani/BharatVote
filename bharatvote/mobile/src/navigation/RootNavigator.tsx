import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Home, Vote, Users, BarChart3, User } from 'lucide-react-native';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../utils/theme';
import { BharatVoteLogo } from '../components/BharatVoteLogo';

import { SplashScreen } from '../screens/SplashScreen';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { VoterDashboardScreen } from '../screens/VoterDashboardScreen';
import { ElectionListScreen } from '../screens/ElectionListScreen';
import { ElectionDetailsScreen } from '../screens/ElectionDetailsScreen';
import { ConstituencyDetailsScreen } from '../screens/ConstituencyDetailsScreen';
import { CandidateListingScreen } from '../screens/CandidateListingScreen';
import { CandidateProfileScreen } from '../screens/CandidateProfileScreen';
import { ManifestoDetailsScreen } from '../screens/ManifestoDetailsScreen';
import { CandidateComparisonScreen } from '../screens/CandidateComparisonScreen';
import { DemoVotingScreen } from '../screens/DemoVotingScreen';
import { VoteConfirmationScreen } from '../screens/VoteConfirmationScreen';
import { ElectionResultsScreen } from '../screens/ElectionResultsScreen';
import { ProfileSettingsScreen } from '../screens/ProfileSettingsScreen';
import { NotificationsScreen } from '../screens/NotificationsScreen';
import { CandidatePortalScreen } from '../screens/CandidatePortalScreen';
import { AdminManageScreen } from '../screens/AdminManageScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function BrandHeaderTitle({ title }: { title: string }) {
  return (
    <View style={styles.headerTitleWrap}>
      <BharatVoteLogo size="sm" variant="mark" />
      <Text style={styles.headerTitleText} numberOfLines={1}>
        {title}
      </Text>
    </View>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.navy,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
          backgroundColor: COLORS.white,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
        },
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={VoterDashboardScreen}
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="ElectionsTab"
        component={ElectionListScreen}
        options={{
          title: 'Elections',
          tabBarIcon: ({ color, size }) => <Vote size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="CandidatesTab"
        component={CandidateListingScreen}
        options={{
          title: 'Candidates',
          tabBarIcon: ({ color, size }) => <Users size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="ResultsTab"
        component={ElectionResultsScreen}
        options={{
          title: 'Results',
          tabBarIcon: ({ color, size }) => <BarChart3 size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileSettingsScreen}
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}

export const RootNavigator: React.FC = () => {
  const { user, isLoading, hasSeenOnboarding } = useAuth();
  const [minSplashDone, setMinSplashDone] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setMinSplashDone(true), 1000);
    return () => clearTimeout(t);
  }, []);

  if (isLoading || !minSplashDone) {
    return <SplashScreen />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          animation: 'slide_from_right',
          headerStyle: { backgroundColor: COLORS.navy },
          headerTintColor: COLORS.white,
          headerShadowVisible: false,
        }}
      >
        {!hasSeenOnboarding ? (
          <Stack.Screen
            name="Onboarding"
            component={OnboardingScreen}
            options={{ headerShown: false }}
          />
        ) : !user ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            <Stack.Screen
              name="Register"
              component={RegisterScreen}
              options={{ headerTitle: () => <BrandHeaderTitle title="Create Account" /> }}
            />
          </>
        ) : (
          <>
            <Stack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />
            <Stack.Screen
              name="ElectionDetails"
              component={ElectionDetailsScreen}
              options={{ headerTitle: () => <BrandHeaderTitle title="Election Details" /> }}
            />
            <Stack.Screen
              name="ConstituencyDetails"
              component={ConstituencyDetailsScreen}
              options={{ headerTitle: () => <BrandHeaderTitle title="My Constituency" /> }}
            />
            <Stack.Screen
              name="CandidateProfile"
              component={CandidateProfileScreen}
              options={{ headerTitle: () => <BrandHeaderTitle title="Candidate Profile" /> }}
            />
            <Stack.Screen
              name="ManifestoDetails"
              component={ManifestoDetailsScreen}
              options={{ headerTitle: () => <BrandHeaderTitle title="Manifesto" /> }}
            />
            <Stack.Screen
              name="CandidateComparison"
              component={CandidateComparisonScreen}
              options={{ headerTitle: () => <BrandHeaderTitle title="Compare Candidates" /> }}
            />
            <Stack.Screen
              name="DemoVoting"
              component={DemoVotingScreen}
              options={{ headerTitle: () => <BrandHeaderTitle title="Cast Your Vote" /> }}
            />
            <Stack.Screen
              name="VoteConfirmation"
              component={VoteConfirmationScreen}
              options={{ headerTitle: () => <BrandHeaderTitle title="Confirm Vote" /> }}
            />
            <Stack.Screen
              name="Notifications"
              component={NotificationsScreen}
              options={{ headerTitle: () => <BrandHeaderTitle title="Notifications" /> }}
            />
            <Stack.Screen
              name="CandidatePortal"
              component={CandidatePortalScreen}
              options={{ headerTitle: () => <BrandHeaderTitle title="Candidate Portal" /> }}
            />
            <Stack.Screen
              name="AdminManage"
              component={AdminManageScreen}
              options={{ headerTitle: () => <BrandHeaderTitle title="Admin Console" /> }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerTitleText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
});
