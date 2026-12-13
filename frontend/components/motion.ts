import { Easing, FadeIn, FadeInDown, FadeInUp, FadeOut, LinearTransition, ReduceMotion } from 'react-native-reanimated';

const ease = Easing.out(Easing.cubic);
export const screenIn = FadeIn.duration(170).reduceMotion(ReduceMotion.System);
export const messageIn = FadeInDown.withInitialValues({ transform: [{ translateY: 8 }] }).duration(210).easing(ease).reduceMotion(ReduceMotion.System);
export const toolsIn = FadeInUp.withInitialValues({ transform: [{ translateY: -4 }] }).duration(160).reduceMotion(ReduceMotion.System);
export const toolsOut = FadeOut.duration(110).reduceMotion(ReduceMotion.System);
export const screenOut = FadeOut.duration(130).reduceMotion(ReduceMotion.System);
export const welcomeIn = FadeInDown.withInitialValues({ transform: [{ translateY: 12 }] })
  .duration(350).easing(ease).reduceMotion(ReduceMotion.System);
export const drawerOpen = { duration: 320, easing: Easing.bezier(0.22, 0.88, 0.25, 1), reduceMotion: ReduceMotion.System };
export const drawerClose = { duration: 265, easing: Easing.bezier(0.32, 0, 0.2, 1), reduceMotion: ReduceMotion.System };
export const resize = LinearTransition.duration(180).easing(ease).reduceMotion(ReduceMotion.System);
