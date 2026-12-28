// Exercise the actual TypeScript HTTP client with an in-memory device and HTTP transport.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const code = ts.transpileModule(
  fs.readFileSync(path.join(__dirname, '../src/services/backendApi.ts'), 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }
).outputText;
function client(env, fetch) {
  let token='test-token';
  const session={getStoredToken:async()=>token,apiLogout:async()=>{token=null}};
  const api = {};
  vm.runInNewContext(code, {
    exports: api,
    fetch,
    process: { env },
    require: (name) =>
      name === './session' ? session : { Platform: { OS: 'android' } },
  });
  return api;
}
test('Both environment variable formats use exactly one API prefix', async () => {
  for (const env of [
    { EXPO_PUBLIC_API_BASE_URL: 'https://example.org/api/v1/' },
    { EXPO_PUBLIC_API_URL: 'https://example.org/' },
    {
      EXPO_PUBLIC_API_BASE_URL: 'https://example.org',
      EXPO_PUBLIC_API_URL: 'https://other.example.org/',
    },
  ]) {
    const api = client(env, async (url) => {
      assert.equal(url, 'https://example.org/api/v1/foods?search=tea%20%26%20milk');
      return Response.json([]);
    });
    await api.apiSearchFoods('tea & milk');
  }
});
test('Session bearer is forwarded and logout delegates to auth provider', async () => {
  const api = client({}, async (url, init) => {
    assert.equal(init.headers.Authorization, 'Bearer test-token');
    assert.ok(url.endsWith('/habits?date=2026-12-28'));
    return Response.json({ water_total_ml: 250 });
  });
  assert.equal((await api.apiFetchHabits('2026-12-28')).water_total_ml, 250);
  await api.apiLogout();
  assert.equal(await api.getStoredToken(), null);
});
test('Device credentials go to local uploads only, never to signed R2 uploads', async () => {
  const api = client(
    { EXPO_PUBLIC_API_BASE_URL: 'http://localhost:8000/api/v1' },
    async (url, init) => {
      if (url === 'file:///photo.jpg') return new Response('mock image');
      assert.equal(init.method, 'PUT');
      if (url.startsWith('https://storage.example.org/'))
        assert.equal(init.headers.Authorization, undefined);
      else {
        assert.equal(url, 'http://localhost:8000/api/v1/media/local-upload/test.jpg');
        assert.equal(init.headers.Authorization, 'Bearer test-token');
      }
      return new Response(null, { status: 204 });
    }
  );
  await api.apiUploadMediaBytes(
    '/api/v1/media/local-upload/test.jpg',
    'file:///photo.jpg',
    'image/jpeg',
    'local'
  );
  await api.apiUploadMediaBytes(
    'https://storage.example.org/signed',
    'file:///photo.jpg',
    'image/jpeg',
    'r2'
  );
});
