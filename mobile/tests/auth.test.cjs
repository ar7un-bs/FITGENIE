const { test } = require("node:test");
const assert = require("node:assert/strict");
const { emailProof } = require("../src/services/emailProof.ts");
const host = "https://test.supabase.co";
const address = "test@example.org";
for (const purpose of ["signup", "recovery"]) {
  test(purpose + " numeric input", () => {
    const proof = emailProof(" 12345678 ", address, purpose, host);
    assert.equal(proof.token, "12345678");
    assert.equal(proof.email, address);
    assert.equal(proof.type, purpose === "signup" ? "email" : "recovery");
  });
  test(purpose + " confirmation link", () => {
    const url =
      host +
      "/auth/v1/verify?type=" +
      purpose +
      "&token=abc123&redirect_to=http://localhost";
    assert.equal(emailProof(url, address, purpose, host).token_hash, "abc123");
    assert.throws(() =>
      emailProof(url.replace("test.", "other."), address, purpose, host),
    );
    assert.throws(() =>
      emailProof(
        url,
        address,
        purpose === "signup" ? "recovery" : "signup",
        host,
      ),
    );
    assert.throws(() => emailProof("", address, purpose, host));
  });
}

const {
  deliveryAddress,
  validEmail,
  checkPassword,
  sendCode,
  authMessage,
} = require("../src/services/authFlow.ts");

test("Email OTP preserves leading zeros and accepts pasted separators", () => {
  assert.deepEqual(emailProof(" 001 2-34 ", address, "login", host), {
    email: address,
    token: "001234",
    type: "email",
  });
  for (const bad of ["", "   ", "123", "1234567890123", "123x56", "hello"])
    assert.throws(() => emailProof(bad, address, "login", host));
});

test("Sign-in links accept the project magic link and reject other purposes", () => {
  const url = host + "/auth/v1/verify?token_hash=example&type=magiclink";
  assert.deepEqual(emailProof(url, address, "login", host), {
    type: "magiclink",
    token_hash: "example",
  });
  for (const purpose of ["signup", "recovery"])
    assert.throws(() => emailProof(url, address, purpose, host));
  for (const other of ["signup", "recovery", "invite"])
    assert.throws(() =>
      emailProof(url.replace("magiclink", other), address, "login", host),
    );
});

test("Email validation normalizes the address before requesting or verifying codes", () => {
  assert.equal(validEmail(" Test@Example.ORG  "), address);
  for (const bad of [
    "",
    "bad",
    "a@b@c.org",
    "missing@host",
    "two words@example.org",
  ])
    assert.throws(() => validEmail(bad));
});
test("New passwords must match and have eight characters", () => {
  assert.throws(() => checkPassword("short", "short"), /8 characters/);
  assert.throws(() => checkPassword("password1", "password2"), /match/);
  checkPassword("password1", "password1");
});

test("Login sends codes for existing accounts only and resend uses the correct API for each purpose", async () => {
  const address = "mock@fitgenie.in";
  const calls = [];
  const record = (method) => async (arg) => {
    calls.push([method, arg]);
    return { error: null };
  };
  const client = {
    signInWithOtp: record("otp"),
    resend: record("resend"),
    resetPasswordForEmail: record("recover"),
  };
  for (const purpose of ["login", "signup", "recovery"])
    await sendCode(client, address, purpose);
  assert.deepEqual(calls, [
    ["otp", { email: address, options: { shouldCreateUser: false } }],
    ["resend", { type: "signup", email: address }],
    ["recover", address],
  ]);
});

test("A failed send propagates the provider error and gives actionable feedback", async () => {
  const error = { status: 429, code: "over_email_send_rate_limit" };
  await assert.rejects(
    sendCode({ signInWithOtp: async () => ({ error }) }, "mock@fitgenie.in", "login"),
    (e) => e === error,
  );
  assert.match(authMessage(error), /limit/);
  assert.match(authMessage({ code: "otp_expired" }), /latest email/);
  assert.match(
    authMessage({ code: "email_address_not_authorized" }),
    /delivery is restricted/,
  );
  assert.match(
    authMessage(new Error("Failed to fetch")),
    /connection|internet/i,
  );
});

test("Bad addresses never reach a provider",async()=>{
 let calls=0;
 const client={resend:async()=>{calls++;return {error:null}}};
 for(const email of ["a..b@gmail.com","a@foo..com","a@-host.com","a@gmial.com","name@example.org","a@host.test","x@foo.c","a@b.com@"]){
  await assert.rejects(sendCode(client,email,"signup"));
 }
 assert.equal(calls,0);
});
test("Development blocks real delivery by default",()=>{
 global.__DEV__=true;
 try{assert.throws(()=>deliveryAddress("mock@fitgenie.in"), /Development/);}
 finally{delete global.__DEV__;}
});
