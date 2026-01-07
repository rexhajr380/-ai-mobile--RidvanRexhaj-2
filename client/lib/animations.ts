import { Easing, WithSpringConfig, WithTimingConfig } from "react-native-reanimated";

export const SpringPresets = {
  gentle: {
    damping: 20,
    mass: 0.8,
    stiffness: 100,
    overshootClamping: false,
  } as WithSpringConfig,
  
  snappy: {
    damping: 15,
    mass: 0.4,
    stiffness: 200,
    overshootClamping: true,
  } as WithSpringConfig,
  
  bouncy: {
    damping: 12,
    mass: 0.5,
    stiffness: 180,
    overshootClamping: false,
  } as WithSpringConfig,
  
  quick: {
    damping: 20,
    mass: 0.3,
    stiffness: 300,
    overshootClamping: true,
  } as WithSpringConfig,
  
  press: {
    damping: 15,
    mass: 0.3,
    stiffness: 150,
    overshootClamping: true,
  } as WithSpringConfig,
};

export const TimingPresets = {
  fast: {
    duration: 150,
    easing: Easing.bezier(0.25, 0.1, 0.25, 1),
  } as WithTimingConfig,
  
  normal: {
    duration: 250,
    easing: Easing.bezier(0.25, 0.1, 0.25, 1),
  } as WithTimingConfig,
  
  slow: {
    duration: 400,
    easing: Easing.bezier(0.25, 0.1, 0.25, 1),
  } as WithTimingConfig,
  
  emphasize: {
    duration: 300,
    easing: Easing.bezier(0.34, 1.56, 0.64, 1),
  } as WithTimingConfig,
};

export const AnimationDurations = {
  instant: 100,
  fast: 150,
  normal: 250,
  slow: 400,
  emphasize: 500,
};

export const ScaleValues = {
  pressed: 0.96,
  active: 0.98,
  hover: 1.02,
  normal: 1,
};
