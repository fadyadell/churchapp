import type { NativeStackScreenProps } from '@react-navigation/native-stack';

export type RootStackParamList = {
  Main: undefined;
  Lessons: undefined;
  LessonDetail: { id: string; title?: string };
  Tasks: undefined;
  TaskDetail: { id: string; title?: string };
  Events: undefined;
  Leaderboard: undefined;
  QRScanner: undefined;
  ChildDetail: { childId: string; name?: string };
  ChangePassword: { forced?: boolean } | undefined;
};

export type ScreenProps<K extends keyof RootStackParamList> = NativeStackScreenProps<RootStackParamList, K>;

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace ReactNavigation {
    // Lets useNavigation() know every screen name and its params.
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface RootParamList extends RootStackParamList {}
  }
}
