import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Dimensions,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Text as SvgText, Defs, LinearGradient, Stop, Rect } from 'react-native-svg';

const { width: screenWidth } = Dimensions.get('window');

export function WelcomeScreen({ navigation }: { navigation: any }): React.ReactElement {
  const insets = useSafeAreaInsets();

  // Fade-in animation on mount
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 850,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  const handlePressGetStarted = () => {
    navigation.navigate('Phone');
  };

  return (
    <View style={styles.container}>
      {/* Foreground UI Elements Overlay */}
      <Animated.View
        style={[
          styles.overlayContainer,
          {
            paddingTop: insets.top,
            paddingBottom: insets.bottom || 16,
            opacity: fadeAnim,
          },
        ]}
      >
        {/* Top 1:1 Illustration Wrapper (Keeps orbits fully contained) */}
        <View style={styles.illustrationWrapper}>
          <Image
            source={require('../../assets/images/welcome_background.png')}
            style={styles.illustrationImage}
            resizeMode="contain"
          />
        </View>

        {/* Bottom Content Section (Fully separated to prevent overlapping) */}
        <View style={styles.contentContainer}>

          {/* Heading & Subtitle Section */}
          <View style={styles.textContainer}>
            <Text style={styles.titleText}>بازی‌های سنتی و محلی</Text>

            {/* SVG Gradient Subheading */}
            <View style={styles.gradientWrapper}>
              <Svg height={45} width="100%">
                <Defs>
                  <LinearGradient id="textGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <Stop offset="0%" stopColor="#1CB0F6" />
                    <Stop offset="50%" stopColor="#C850C0" />
                    <Stop offset="100%" stopColor="#FF7A00" />
                  </LinearGradient>
                </Defs>
                <SvgText
                  fill="url(#textGrad)"
                  fontSize={28}
                  fontWeight="bold"
                  x="50%"
                  y="30"
                  textAnchor="middle"
                  fontFamily="System"
                >
                  شروع از اینجا
                </SvgText>
              </Svg>
            </View>
          </View>

          {/* CTA Button Section */}
          <View style={styles.actionContainer}>
            <TouchableOpacity
              style={styles.button}
              activeOpacity={0.8}
              onPress={handlePressGetStarted}
              testID="welcome-get-started"
            >
              <Text style={styles.buttonText}>شروع کنید</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  overlayContainer: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  illustrationWrapper: {
    width: screenWidth,
    height: screenWidth * 1.25, // Enlarged for visual impact
    justifyContent: 'center',
    alignItems: 'center',
  },
  illustrationImage: {
    width: '100%',
    height: '100%',
  },
  contentContainer: {
    flex: 1,
    width: '100%',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 8,
  },

  textContainer: {
    alignItems: 'center',
    width: '100%',
  },
  titleText: {
    fontSize: 26,
    fontWeight: '800',
    color: '#1A1A2E',
    textAlign: 'center',
    marginBottom: 4,
  },
  gradientWrapper: {
    width: '100%',
    height: 45,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionContainer: {
    width: '100%',
    alignItems: 'center',
  },
  button: {
    backgroundColor: '#121212',
    width: '90%',
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});

export default WelcomeScreen;
