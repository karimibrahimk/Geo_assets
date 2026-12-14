// Sign-in texts (SCR-01), from the approved prototype. `hide` and `signingIn` are build-only states (design-verification D-06).
export const ar = {
  welcome: 'مرحبًا بك',
  signTitle: 'حصر أصول المرافق على الخريطة',
  signSub: 'سجّل الأصول، وتابع حالتها، وتجنّب التكرار.',
  username: 'اسم المستخدم',
  password: 'كلمة المرور',
  show: 'إظهار',
  hide: 'إخفاء',
  signin: 'تسجيل الدخول',
  signingIn: 'جارٍ تسجيل الدخول…',
  badLogin: 'اسم المستخدم أو كلمة المرور غير صحيحة.',
  sessionEnded: 'انتهت جلستك. يرجى تسجيل الدخول مرة أخرى.',
  req: 'هذا الحقل مطلوب.',
  serverError: 'حدث خطأ غير متوقع. حاول مرة أخرى.',
};

export const en: typeof ar = {
  welcome: 'Welcome back',
  signTitle: 'Field assets inventory on the map',
  signSub: 'Register assets, follow their condition, avoid duplicates.',
  username: 'Username',
  password: 'Password',
  show: 'Show',
  hide: 'Hide',
  signin: 'Sign in',
  signingIn: 'Signing in…',
  badLogin: 'Username or password is incorrect.',
  sessionEnded: 'Your session ended. Please sign in again.',
  req: 'This field is required.',
  serverError: 'Something went wrong. Please try again.',
};
