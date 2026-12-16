interface ImportMetaEnv {
  readonly DEV?: boolean;
  readonly PROD?: boolean;
  readonly MODE?: string;
  readonly [key: string]: unknown;
}

interface ImportMeta {
  readonly env?: ImportMetaEnv;
}
