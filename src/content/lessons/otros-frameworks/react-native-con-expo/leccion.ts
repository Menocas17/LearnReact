import type { LessonDef } from "@/content/types";
import { ejercicios } from "./ejercicios";
import { preguntas } from "./preguntas";

export const reactNativeConExpo: LessonDef = {
  id: "otros-frameworks/react-native-con-expo",
  moduleId: "m23",
  slug: "react-native-con-expo",
  title: "React Native con Expo (opcional)",
  summary:
    "Portar a móvil un componente web que se rompe: el mismo React con otro vocabulario (View, Text, Pressable, FlatList), estilos con StyleSheet y sin cascada, flexbox con la columna por defecto, y un proyecto Expo. Lo que se puede comprobar sin emulador, y lo que no.",
  concepts: ["fw.react-native"],
  minutes: 60,
  questions: preguntas,
  exercises: ejercicios,
  videos: [
    {
      youtubeId: "vFW_TxKLyrE",
      title: "Expo in 100 Seconds",
      channel: "Fireship",
      lang: "en",
      focus: "Visión general de Expo para apps React Native.",
    },
  ],
  sources: [
    { title: "React Native: Core Components and Native Components", url: "https://reactnative.dev/docs/intro-react-native-components" },
    { title: "React Native: Style", url: "https://reactnative.dev/docs/style" },
    { title: "React Native: StyleSheet", url: "https://reactnative.dev/docs/stylesheet" },
    { title: "React Native: Layout with Flexbox", url: "https://reactnative.dev/docs/flexbox" },
    { title: "React Native: Height and Width", url: "https://reactnative.dev/docs/height-and-width" },
    { title: "React Native: Layout Props", url: "https://reactnative.dev/docs/layout-props" },
    { title: "React Native: Text", url: "https://reactnative.dev/docs/text" },
    { title: "React Native: Pressable", url: "https://reactnative.dev/docs/pressable" },
    { title: "React Native: FlatList", url: "https://reactnative.dev/docs/flatlist" },
    { title: "React Native: Using Hermes", url: "https://reactnative.dev/docs/hermes" },
    { title: "Expo: Create a project", url: "https://docs.expo.dev/get-started/create-a-project/" },
    { title: "Expo: Set up your environment", url: "https://docs.expo.dev/get-started/set-up-your-environment/" },
    { title: "Expo Router: core concepts", url: "https://docs.expo.dev/router/basics/core-concepts/" },
    { title: "Expo: Glossary of terms", url: "https://docs.expo.dev/more/glossary-of-terms/" },
  ],
  reviewed: {
    date: "2026-12-24",
    versions: {
      expo: "58.1.5",
      "react-native": "0.88.2",
      react: "19.3.0",
      typescript: "5.9.3",
      "yoga-layout": "3.2.1",
      node: "22",
    },
  },
};
