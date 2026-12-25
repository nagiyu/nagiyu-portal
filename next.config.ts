import fs from 'fs';
import path from 'path';
import type { NextConfig } from 'next';
import { buildRedirects } from './src/lib/redirects';

/** 自前のワークスペースパッケージを判別する接頭辞 */
const WORKSPACE_SCOPE = '@nagiyu/';

const ERROR_MESSAGES = {
  PACKAGE_JSON_READ_FAILED: 'package.json の読み込みに失敗しました',
} as const;

/**
 * このサービスの package.json が依存する `@nagiyu/*` を列挙する。
 * 手書きの一覧は依存の増減に追従せず食い違うため、package.json から導く。
 */
function resolveWorkspaceDependencies(): string[] {
  const packageJsonPath = path.join(__dirname, 'package.json');
  let packageJson: {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  try {
    packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(`${ERROR_MESSAGES.PACKAGE_JSON_READ_FAILED}: ${packageJsonPath} (${reason})`, {
      cause: error,
    });
  }

  const names = new Set([
    ...Object.keys(packageJson.dependencies ?? {}),
    ...Object.keys(packageJson.devDependencies ?? {}),
  ]);
  return [...names].filter((name) => name.startsWith(WORKSPACE_SCOPE));
}

const nextConfig: NextConfig = {
  output: 'standalone',
  transpilePackages: resolveWorkspaceDependencies(),
  // next dev に、サービスのディレクトリへ AGENTS.md を作らせない。エージェント向けの指示はリポジトリ直下に一本化している
  agentRules: false,
  // 同じ理由で、更新を促す指示に従うよう求める文も AGENTS.md に書かせない。agentRules とは別の設定になっている。
  // next dev と next build が自分で行う脆弱性の確認も止まる。依存の脆弱性は、npm audit を使う週次の npm チェックで調べる
  experimental: { agentUpgrade: false },
  // Keep isomorphic-dompurify (and its jsdom dependency) as native Node.js modules
  // to avoid webpack bundling issues with jsdom's __dirname-based CSS file loading
  serverExternalPackages: ['isomorphic-dompurify'],
  // 撤廃記事の恒久リダイレクト（permanent: true は 308 を返す。SEO 整備）
  async redirects() {
    return buildRedirects();
  },
};

export default nextConfig;
