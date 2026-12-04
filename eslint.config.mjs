import { defineConfig, globalIgnores } from 'eslint/config';
import base from '@nagiyu/eslint-config/base';
import next from '@nagiyu/eslint-config-next';
import noRestrictedMui from '@nagiyu/ui/eslint';

export default defineConfig([
  ...base,
  ...next,
  noRestrictedMui,
  // infra/ は別の npm プロジェクトで、lint は infra 側が行う
  globalIgnores(['infra/']),
]);
