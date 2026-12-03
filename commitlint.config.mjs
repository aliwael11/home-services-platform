export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [2, 'always', ['api', 'dashboard', 'mobile', 'docs', 'adr', 'repo', 'ci', 'deps']],
  },
};
