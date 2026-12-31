// Test helper: the real auth routes, guard and main tabs inside Expo Router's
// test renderer, with the API stubbed by path. Used by the screen tests.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderRouter } from 'expo-router/testing-library';
import * as SecureStore from 'expo-secure-store';
import { Text } from 'react-native';

import AppLayout from '../src/app/(app)/_layout';
import TabsLayout from '../src/app/(app)/(tabs)/_layout';
import AccountTab from '../src/app/(app)/(tabs)/account';
import Chat from '../src/app/(app)/chats/[id]';
import ChatsLayout from '../src/app/(app)/chats/_layout';
import WalletLayout from '../src/app/(app)/wallet/_layout';
import WalletScreen from '../src/app/(app)/wallet/index';
import SettingsLayout from '../src/app/(app)/settings/_layout';
import MyAddressesScreen from '../src/app/(app)/settings/addresses';
import NewPasswordScreen from '../src/app/(app)/settings/new-password';
import ProfileScreen from '../src/app/(app)/settings/profile';
import PostTab from '../src/app/(app)/(tabs)/index';
import MessagesTab from '../src/app/(app)/(tabs)/messages';
import ShopTab from '../src/app/(app)/(tabs)/shop';
import CreatePostAddress from '../src/app/(app)/create-post/address';
import CreatePostBudget from '../src/app/(app)/create-post/budget';
import CreatePostCategory from '../src/app/(app)/create-post/category';
import CreatePostItems from '../src/app/(app)/create-post/items';
import CreatePostLayout, { unstable_settings as createPostSettings } from '../src/app/(app)/create-post/_layout';
import CreatePostNote from '../src/app/(app)/create-post/note';
import CreatePostReview from '../src/app/(app)/create-post/review';
import CreatePostSuccess from '../src/app/(app)/create-post/success';
import MyPostsLayout from '../src/app/(app)/my-posts/_layout';
import MyPost from '../src/app/(app)/my-posts/[id]';
import MyPosts from '../src/app/(app)/my-posts/index';
import Welcome from '../src/app/(app)/welcome';
import AuthLayout, { unstable_settings as authSettings } from '../src/app/(auth)/_layout';
import Login from '../src/app/(auth)/login';
import Onboarding from '../src/app/(auth)/onboarding';
import SignupGoal from '../src/app/(auth)/signup/goal';
import SignupPhone from '../src/app/(auth)/signup/phone';
import SignupProfile from '../src/app/(auth)/signup/profile';
import { RootNavigator } from '../src/features/auth/RootNavigator';
import { Stack } from 'expo-router';
import { SessionProvider } from '../src/features/auth/session-provider';
import { SignupDraftProvider, type SignupDraft } from '../src/features/auth/signup-draft';
import { PostDraftProvider, type PostDraft } from '../src/features/post/post-draft';
import { api, type ApiRequest } from '../src/lib/api';
import { ApiError } from '../src/lib/api-error';
import { resetTokenCacheForTests, saveTokens } from '../src/lib/session';

const store = SecureStore as unknown as { __reset: () => void };

export const user = {
  id: 'u1',
  firstName: 'Ada',
  lastName: 'Obi',
  email: 'ada@mail.com',
  phone: '+2348031234567',
  avatarUrl: null,
  goal: 'BUY' as const,
  createdAt: '2026-12-28T00:00:00.000Z',
};

type Handler = (request: ApiRequest) => unknown;

/** Answers `api.request` by path, query string left off. A handler may throw (e.g. an ApiError). */
export function stubApi(handlers: Record<string, Handler>) {
  return jest.spyOn(api, 'request').mockImplementation(async (request: ApiRequest) => {
    const handler = handlers[request.path] ?? handlers[request.path.split('?')[0]];
    if (!handler) throw new Error(`No stub for ${request.path}`);
    return handler(request);
  }) as unknown as jest.SpyInstance<Promise<unknown>, [ApiRequest]>;
}

export const apiError = (status: number, message: string, fields?: Record<string, string>) =>
  new ApiError(status, { statusCode: status, message, ...(fields ? { fields } : {}) });

type Options = {
  signedIn?: boolean;
  draft?: Partial<SignupDraft>;
  /** Start the create-post flow with this draft instead of the Post tab's params. */
  postDraft?: Partial<PostDraft>;
  initialUrl?: string;
  /** Draw the launch splash, as on a real app start. Off by default so screens are tappable at once. */
  launch?: boolean;
};

export async function renderAuthApp({
  signedIn = false,
  draft,
  postDraft,
  initialUrl = '/',
  launch = false,
}: Options = {}) {
  store.__reset();
  resetTokenCacheForTests();
  if (signedIn) {
    await saveTokens({ accessToken: 'a1', refreshToken: 'r1' });
    resetTokenCacheForTests();
  }
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });

  function Root() {
    return (
      <QueryClientProvider client={queryClient}>
        <SessionProvider>
          <RootNavigator launch={launch} />
        </SessionProvider>
      </QueryClientProvider>
    );
  }

  function SignupLayout() {
    return (
      <SignupDraftProvider initial={draft}>
        <Stack screenOptions={{ headerShown: false }} />
      </SignupDraftProvider>
    );
  }

  function PostDraftLayout() {
    return (
      <PostDraftProvider initial={postDraft}>
        <Stack screenOptions={{ headerShown: false }} />
      </PostDraftProvider>
    );
  }

  const screen = (name: string) => () => <Text>{name}</Text>;

  const result = await renderRouter(
    {
      _layout: Root,
      '(app)/_layout': AppLayout,
      '(app)/(tabs)/_layout': TabsLayout,
      '(app)/(tabs)/index': PostTab,
      '(app)/(tabs)/shop': ShopTab,
      '(app)/(tabs)/messages': MessagesTab,
      '(app)/(tabs)/account': AccountTab,
      '(app)/welcome': Welcome,
      '(app)/create-post/_layout': {
        default: postDraft ? PostDraftLayout : CreatePostLayout,
        unstable_settings: createPostSettings,
      },
      '(app)/create-post/category': CreatePostCategory,
      '(app)/create-post/items': CreatePostItems,
      '(app)/create-post/note': CreatePostNote,
      '(app)/create-post/budget': CreatePostBudget,
      '(app)/create-post/address': CreatePostAddress,
      '(app)/create-post/review': CreatePostReview,
      '(app)/create-post/success': CreatePostSuccess,
      '(app)/my-posts/_layout': MyPostsLayout,
      '(app)/my-posts/index': MyPosts,
      '(app)/my-posts/[id]': MyPost,
      '(app)/chats/_layout': ChatsLayout,
      '(app)/chats/[id]': Chat,
      '(app)/wallet/_layout': WalletLayout,
      '(app)/wallet/index': WalletScreen,
      '(app)/settings/_layout': SettingsLayout,
      '(app)/settings/addresses': MyAddressesScreen,
      '(app)/settings/profile': ProfileScreen,
      '(app)/settings/new-password': NewPasswordScreen,
      '(auth)/_layout': { default: AuthLayout, unstable_settings: authSettings },
      '(auth)/onboarding': Onboarding,
      '(auth)/signup/_layout': { default: SignupLayout, unstable_settings: { anchor: 'phone' } },
      '(auth)/signup/phone': SignupPhone,
      '(auth)/signup/profile': SignupProfile,
      '(auth)/signup/goal': SignupGoal,
      '(auth)/login': Login,
      'dev/design-system': screen('Design system'),
    },
    { initialUrl },
  );
  return { ...result, queryClient };
}

/** The Post tab's greeting for the stub user, whatever the time of day. */
export const POST_TAB_GREETING = /^Good (morning|afternoon|evening), Ada$/;
