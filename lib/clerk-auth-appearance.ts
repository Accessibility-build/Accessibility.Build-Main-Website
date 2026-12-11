import type { Appearance } from "@clerk/types"

export const clerkThemeAppearance = {
  variables: {
    colorPrimary: 'hsl(var(--primary))',
    colorBackground: 'hsl(var(--background))',
    colorInputBackground: 'hsl(var(--background))',
    colorInputText: 'hsl(var(--foreground))',
    colorText: 'hsl(var(--foreground))',
    colorTextSecondary: 'hsl(var(--muted-foreground))',
    colorNeutral: 'hsl(var(--muted))',
    colorDanger: 'hsl(var(--destructive))',
    borderRadius: '0.75rem',
    fontFamily: 'var(--font-sans)',
  },
  elements: {
    card: 'bg-background text-foreground shadow-none border border-border',
    formFieldLabel: 'text-foreground',
    formFieldInput: 'bg-background text-foreground border border-input',
    formButtonPrimary: 'bg-primary hover:bg-primary/90 text-primary-foreground',
    footerActionText: 'text-muted-foreground',
    footerActionLink: 'text-primary hover:text-primary/80',
    socialButtonsBlockButton:
      'bg-background text-foreground border border-input hover:bg-accent hover:text-accent-foreground',
    socialButtonsBlockButtonText: 'text-foreground',
    identityPreviewText: 'text-foreground',
    identityPreviewEditButton: 'text-primary hover:text-primary/80',
    formResendCodeLink: 'text-primary hover:text-primary/80',
    otpCodeFieldInput: 'bg-background text-foreground border border-input',
    alertText: 'text-foreground',
    formFieldErrorText: 'text-destructive',
    // Account menu (UserButton). Clerk derives its secondary and menu text from the variables above,
    // and those derived shades failed contrast; these explicit slates pass AA in both themes
    // (name / username / menu items: light 20.2 / 7.6 / 14.6:1 on white, dark 17.9 / 7.0 / 14.5:1 on slate-900).
    userButtonPopoverCard: '!border !border-slate-200 !bg-white dark:!border-slate-700 dark:!bg-slate-900',
    userButtonPopoverMain: '!bg-white dark:!bg-slate-900',
    userPreviewMainIdentifier: '!text-slate-950 dark:!text-white',
    userPreviewMainIdentifierText: '!text-slate-950 dark:!text-white',
    userPreviewSecondaryIdentifier: '!text-slate-600 dark:!text-slate-400',
    userButtonPopoverActionButton:
      '!text-slate-800 hover:!bg-slate-100 hover:!text-slate-950 dark:!text-slate-200 dark:hover:!bg-slate-800 dark:hover:!text-white',
    userButtonPopoverActionButtonIconBox: '!text-slate-600 dark:!text-slate-400',
    userButtonPopoverActionButtonIcon: '!text-slate-600 !opacity-100 dark:!text-slate-400',
    userButtonPopoverFooter: '!bg-slate-50 !text-slate-600 dark:!bg-slate-950 dark:!text-slate-400',
  },
} as const

const authFocus = "focus-visible:!outline-none focus-visible:!ring-2 focus-visible:!ring-blue-700 focus-visible:!ring-offset-2 dark:focus-visible:!ring-blue-300 dark:focus-visible:!ring-offset-slate-950"
const authLink = `!font-medium !text-blue-700 !underline !underline-offset-4 hover:!text-blue-800 dark:!text-blue-300 dark:hover:!text-blue-200 ${authFocus}`
const authField = `!min-h-11 !rounded-xl !border !border-slate-500 !bg-white !text-base !text-slate-950 !shadow-none placeholder:!text-slate-500 aria-[invalid=true]:!border-red-700 dark:!border-slate-500 dark:!bg-slate-950 dark:!text-white dark:placeholder:!text-slate-400 dark:aria-[invalid=true]:!border-red-300 ${authFocus}`

/** Only the standalone sign-in/up forms use these overrides; profiles keep the site theme. */
export const clerkEmbeddedAuthAppearance = {
  ...clerkThemeAppearance,
  elements: {
    ...clerkThemeAppearance.elements,
    rootBox: '!w-full !min-w-0 !max-w-full',
    cardBox: '!w-full !min-w-0 !max-w-full !overflow-visible !rounded-none !border-0 !bg-transparent !shadow-none',
    card: '!w-full !min-w-0 !max-w-full !gap-5 !rounded-none !border-0 !bg-transparent !p-0 !shadow-none',
    header: '!gap-0 !text-left',
    // Keep these visible: Clerk also uses them for verification, recovery, and MFA.
    headerTitle: '!text-left !text-2xl !font-bold !leading-tight !tracking-[-0.03em] !text-slate-950 dark:!text-white',
    headerSubtitle: '!mt-1 !text-left !text-sm !leading-6 !text-slate-600 dark:!text-slate-400',
    main: '!gap-4',
    form: '!gap-4',
    formFieldLabel: '!text-sm !font-medium !text-slate-800 dark:!text-slate-200',
    formFieldInput: authField,
    formFieldInputShowPasswordButton: `!min-h-11 !min-w-11 !text-slate-600 dark:!text-slate-300 ${authFocus}`,
    formFieldAction: `!inline-flex !min-h-11 !items-center ${authLink}`,
    formButtonPrimary: `!min-h-11 !rounded-xl !bg-slate-950 !text-base !font-semibold !normal-case !text-white !shadow-none hover:!bg-slate-800 dark:!bg-white dark:!text-slate-950 dark:hover:!bg-slate-200 ${authFocus}`,
    socialButtonsBlockButton: `!min-h-11 !rounded-xl !border !border-slate-300 !bg-white !text-slate-950 !shadow-none hover:!bg-slate-50 dark:!border-slate-700 dark:!bg-slate-950 dark:!text-white dark:hover:!bg-slate-900 ${authFocus}`,
    socialButtonsBlockButtonText: '!text-sm !font-medium !text-slate-950 dark:!text-white',
    socialButtonsIconButton: `!min-h-11 !min-w-11 !rounded-xl !border-slate-300 !bg-white !shadow-none hover:!bg-slate-50 dark:!border-slate-500 dark:!bg-slate-950 dark:hover:!bg-slate-900 ${authFocus}`,
    dividerLine: '!bg-slate-200 dark:!bg-slate-800',
    dividerText: '!text-sm !text-slate-600 dark:!text-slate-400',
    footer: '!rounded-none !border-0 !bg-transparent !bg-none !px-0 !pb-0 !pt-3',
    footerAction: '!p-0 !flex-wrap !items-center !justify-start !gap-x-1.5 !gap-y-0',
    footerActionText: '!m-0 !text-sm !leading-6 !text-slate-600 dark:!text-slate-400',
    footerActionLink: `!inline-flex !min-h-11 !items-center !text-sm ${authLink}`,
    identityPreviewText: '!text-sm !text-slate-800 dark:!text-slate-200',
    identityPreviewEditButton: `!min-h-11 !min-w-11 ${authLink}`,
    formResendCodeLink: `!inline-flex !min-h-11 !items-center ${authLink}`,
    otpCodeFieldInput: `${authField} !w-10 !min-w-0 !px-0 !text-center`,
    otpCodeFieldInputs: '!gap-2',
    formFieldErrorText: '!text-sm !text-red-700 dark:!text-red-300',
    alertText: '!text-sm !leading-6 !text-slate-800 dark:!text-slate-200',
    backLink: `!inline-flex !min-h-11 !items-center ${authLink}`,
  },
} as const satisfies Appearance
