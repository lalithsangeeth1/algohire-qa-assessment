const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
fs.mkdirSync(path.join(root, 'api'), { recursive: true });
fs.mkdirSync(path.join(root, 'evidence', 'api'), { recursive: true });

const commonTests = `
pm.test('Response time is below shared-environment threshold (5000 ms)', () => pm.expect(pm.response.responseTime).to.be.below(5000));
pm.test('Server header is present', () => pm.expect(pm.response.headers.has('Server')).to.eql(true));
`;

function item(name, method, url, options = {}) {
  const rawUrl = options.absoluteUrl || `{{baseUrl}}${url}`;
  const req = {
    method,
    header: options.headers || [],
    url: { raw: rawUrl, host: options.absoluteUrl ? ['automationintesting', 'online'] : ['{{baseUrl}}'], path: url.replace(/^\//, '').split('/') }
  };
  if (options.body !== undefined) req.body = { mode: 'raw', raw: typeof options.body === 'string' ? options.body : JSON.stringify(options.body, null, 2), options: { raw: { language: 'json' } } };
  if (options.auth) req.auth = options.auth;
  const scripts = [];
  if (options.pre) scripts.push({ listen: 'prerequest', script: { type: 'text/javascript', exec: options.pre.split('\n') } });
  scripts.push({ listen: 'test', script: { type: 'text/javascript', exec: `${commonTests}\n${options.tests || ''}`.split('\n') } });
  return { name, request: req, event: scripts };
}

const jsonHeaders = [
  { key: 'Content-Type', value: 'application/json' },
  { key: 'Accept', value: 'application/json' }
];
const tokenHeaders = [...jsonHeaders, { key: 'Cookie', value: 'token={{token}}', type: 'text' }];
const bookingBody = `{
  "firstname": "{{firstname}}",
  "lastname": "{{lastname}}",
  "totalprice": 321,
  "depositpaid": true,
  "bookingdates": { "checkin": "2027-03-12", "checkout": "2027-03-14" },
  "additionalneeds": "Vegetarian breakfast"
}`;

const items = [
  item('01 Health check', 'GET', '/ping', { tests: `
pm.test('Health check returns the observed documented example status 201', () => pm.response.to.have.status(201));
pm.test('Health check body is Created', () => pm.expect(pm.response.text()).to.eql('Created'));
`}),
  item('02 Create auth token - valid credentials', 'POST', '/auth', { headers: jsonHeaders, body: `{"username":"{{username}}","password":"{{password}}"}`, tests: `
pm.test('Valid authentication returns 200', () => pm.response.to.have.status(200));
const body = pm.response.json();
pm.test('Token is non-empty', () => pm.expect(body.token).to.be.a('string').and.not.empty);
pm.environment.set('token', body.token);
`}),
  item('03 Create auth token - invalid credentials', 'POST', '/auth', { headers: jsonHeaders, body: `{"username":"invalid-{{runId}}","password":"wrong"}`, tests: `
pm.test('Invalid credentials are rejected semantically', () => pm.expect(pm.response.json().reason).to.eql('Bad credentials'));
pm.test('Observed invalid credential status is 200', () => pm.response.to.have.status(200));
`}),
  item('04 List booking IDs', 'GET', '/booking', { headers: [{ key: 'Accept', value: 'application/json' }], tests: `
pm.test('List returns 200', () => pm.response.to.have.status(200));
pm.test('List is an array of numeric IDs', () => { const b=pm.response.json(); pm.expect(b).to.be.an('array'); b.slice(0,10).forEach(x=>pm.expect(x.bookingid).to.be.a('number')); });
`}),
  item('05 Create primary booking', 'POST', '/booking', { headers: jsonHeaders, body: bookingBody, tests: `
pm.test('Create returns 200', () => pm.response.to.have.status(200));
const body=pm.response.json(); pm.environment.set('bookingId', body.bookingid);
pm.test('Created booking echoes dynamic guest data', () => { pm.expect(body.booking.firstname).to.eql(pm.environment.get('firstname')); pm.expect(body.booking.lastname).to.eql(pm.environment.get('lastname')); });
pm.test('Created booking has numeric ID', () => pm.expect(body.bookingid).to.be.a('number'));
`}),
  item('06 Get primary booking', 'GET', '/booking/{{bookingId}}', { headers: [{ key: 'Accept', value: 'application/json' }], tests: `
pm.test('Get returns 200', () => pm.response.to.have.status(200));
const body=pm.response.json(); pm.test('Retrieved record matches created data', () => { pm.expect(body.firstname).to.eql(pm.environment.get('firstname')); pm.expect(body.bookingdates.checkout).to.eql('2027-03-14'); });
`}),
  item('07 Full update with token cookie', 'PUT', '/booking/{{bookingId}}', { headers: tokenHeaders, body: `{
 "firstname":"{{firstname}}","lastname":"Updated-{{runId}}","totalprice":450,"depositpaid":false,
 "bookingdates":{"checkin":"2027-03-13","checkout":"2027-03-16"},"additionalneeds":"Late arrival"
}`, tests: `
pm.test('Token-authenticated update returns 200', () => pm.response.to.have.status(200));
const b=pm.response.json(); pm.test('Full update replaces values',()=>{pm.expect(b.lastname).to.eql('Updated-'+pm.environment.get('runId'));pm.expect(b.totalprice).to.eql(450);pm.expect(b.depositpaid).to.eql(false);});
`}),
  item('08 Partial update with token cookie', 'PATCH', '/booking/{{bookingId}}', { headers: tokenHeaders, body: `{"firstname":"Patched-{{runId}}","additionalneeds":"Quiet room"}`, tests: `
pm.test('Token-authenticated partial update returns 200', () => pm.response.to.have.status(200));
const b=pm.response.json(); pm.test('Patch changes selected fields and preserves others',()=>{pm.expect(b.firstname).to.eql('Patched-'+pm.environment.get('runId'));pm.expect(b.totalprice).to.eql(450);pm.expect(b.additionalneeds).to.eql('Quiet room');});
`}),
  item('09 Verify updated booking', 'GET', '/booking/{{bookingId}}', { headers: [{ key: 'Accept', value: 'application/json' }], tests: `
pm.test('Verification get returns 200',()=>pm.response.to.have.status(200)); const b=pm.response.json();
pm.test('Persisted values match the chained updates',()=>{pm.expect(b.firstname).to.eql('Patched-'+pm.environment.get('runId'));pm.expect(b.lastname).to.eql('Updated-'+pm.environment.get('runId'));pm.expect(b.bookingdates.checkout).to.eql('2027-03-16');});
`}),
  item('10 Update without authentication', 'PATCH', '/booking/{{bookingId}}', { headers: jsonHeaders, body: `{"firstname":"MustNotApply"}`, tests: `
pm.test('Missing authentication is forbidden',()=>pm.response.to.have.status(403)); pm.test('Forbidden body is returned',()=>pm.expect(pm.response.text()).to.include('Forbidden'));
`}),
  item('11 Update with invalid token', 'PATCH', '/booking/{{bookingId}}', { headers: [...jsonHeaders, { key: 'Cookie', value: 'token=definitely-invalid' }], body: `{"firstname":"MustNotApply"}`, tests: `
pm.test('Invalid token is forbidden',()=>pm.response.to.have.status(403));
`}),
  item('12 Full update with Basic authentication', 'PUT', '/booking/{{bookingId}}', { headers: jsonHeaders, auth: { type: 'basic', basic: [{ key: 'username', value: '{{username}}', type: 'string' }, { key: 'password', value: '{{password}}', type: 'string' }] }, body: `{
 "firstname":"Basic-{{runId}}","lastname":"Updated-{{runId}}","totalprice":451,"depositpaid":true,
 "bookingdates":{"checkin":"2027-03-13","checkout":"2027-03-16"},"additionalneeds":"Basic auth verified"
}`, tests: `
pm.test('Documented Basic auth method succeeds',()=>pm.response.to.have.status(200)); pm.test('Basic-auth update persisted response value',()=>pm.expect(pm.response.json().firstname).to.eql('Basic-'+pm.environment.get('runId')));
`}),
  item('13 Public GET with invalid credentials header', 'GET', '/booking/{{bookingId}}', { headers: [{ key: 'Accept', value: 'application/json' }, { key: 'Authorization', value: 'Basic aW52YWxpZDppbnZhbGlk' }], tests: `
pm.test('Public GET remains accessible despite irrelevant invalid auth',()=>pm.response.to.have.status(200));
`}),
  item('14 Reject zero-night booking', 'POST', '/booking', { headers: jsonHeaders, body: `{
 "firstname":"ZeroNight","lastname":"{{runId}}","totalprice":100,"depositpaid":false,
 "bookingdates":{"checkin":"2027-04-10","checkout":"2027-04-10"},"additionalneeds":"Validation probe"
}`, tests: `
if (pm.response.code===200) { pm.environment.set('zeroNightId', pm.response.json().bookingid); }
pm.test('Zero-night booking should be rejected with 4xx',()=>pm.expect(pm.response.code).to.be.within(400,499));
`}),
  item('15 Reject inverted-date booking', 'POST', '/booking', { headers: jsonHeaders, body: `{
 "firstname":"Inverted","lastname":"{{runId}}","totalprice":100,"depositpaid":false,
 "bookingdates":{"checkin":"2027-04-12","checkout":"2027-04-10"},"additionalneeds":"Validation probe"
}`, tests: `
if (pm.response.code===200) { pm.environment.set('invertedDateId', pm.response.json().bookingid); }
pm.test('Checkout before check-in should be rejected with 4xx',()=>pm.expect(pm.response.code).to.be.within(400,499));
`}),
  item('16 Reject negative total price', 'POST', '/booking', { headers: jsonHeaders, body: `{
 "firstname":"NegativePrice","lastname":"{{runId}}","totalprice":-1,"depositpaid":false,
 "bookingdates":{"checkin":"2027-04-10","checkout":"2027-04-11"},"additionalneeds":"Validation probe"
}`, tests: `
if (pm.response.code===200) { pm.environment.set('negativePriceId', pm.response.json().bookingid); }
pm.test('Negative total price should be rejected with 4xx',()=>pm.expect(pm.response.code).to.be.within(400,499));
`}),
  item('17 Documentation example method - partial body sent as PUT', 'PUT', '/booking/{{bookingId}}', { headers: tokenHeaders, body: `{"firstname":"DocLiteral"}`, tests: `
pm.test('Literal PUT with partial body does not succeed as a partial update',()=>pm.expect(pm.response.code).to.not.eql(200));
`}),
  item('18 Delete primary booking', 'DELETE', '/booking/{{bookingId}}', { headers: [{ key: 'Cookie', value: 'token={{token}}' }], tests: `
pm.test('Authenticated delete returns observed documented example status 201',()=>pm.response.to.have.status(201));
`}),
  item('19 Verify deleted booking is gone', 'GET', '/booking/{{bookingId}}', { headers: [{ key: 'Accept', value: 'application/json' }], tests: `
pm.test('Deleted booking returns 404',()=>pm.response.to.have.status(404)); pm.test('Deleted booking body is Not Found',()=>pm.expect(pm.response.text()).to.include('Not Found'));
`}),
  item('20 Cleanup zero-night probe', 'DELETE', '/booking/{{zeroNightId}}', { headers: [{ key: 'Cookie', value: 'token={{token}}' }], pre: `if (!pm.environment.get('zeroNightId')) { postman.setNextRequest('21 Cleanup inverted-date probe'); }`, tests: `
pm.test('Created zero-night probe was cleaned up',()=>pm.expect([201,404]).to.include(pm.response.code));
`}),
  item('21 Cleanup inverted-date probe', 'DELETE', '/booking/{{invertedDateId}}', { headers: [{ key: 'Cookie', value: 'token={{token}}' }], pre: `if (!pm.environment.get('invertedDateId')) { postman.setNextRequest('22 Cleanup negative-price probe'); }`, tests: `
pm.test('Created inverted-date probe was cleaned up',()=>pm.expect([201,404]).to.include(pm.response.code));
`}),
  item('22 Cleanup negative-price probe', 'DELETE', '/booking/{{negativePriceId}}', { headers: [{ key: 'Cookie', value: 'token={{token}}' }], tests: `
pm.test('Created negative-price probe was cleaned up',()=>pm.expect([201,404]).to.include(pm.response.code));
`}),
  item('23 Replay captured website availability request - inverted dates', 'GET', '/ui-api/room?checkin=2027-04-12&checkout=2027-04-10', { absoluteUrl: 'https://automationintesting.online/ui-api/room?checkin=2027-04-12&checkout=2027-04-10', headers: [{ key: 'Accept', value: 'application/json' }], tests: `
pm.test('Website API should reject checkout before check-in with 4xx',()=>pm.expect(pm.response.code).to.be.within(400,499));
pm.test('Observed response currently contains rooms',()=>pm.expect(pm.response.json().rooms).to.be.an('array').and.not.empty);
`})
];

const collection = {
  info: {
    _postman_id: 'b6f1c52c-f706-4a56-a08c-qa-assessment-2026',
    name: 'Algohire QA - Restful-booker verified collection',
    description: 'Self-contained positive, negative, edge, authentication, permission and cleanup workflow. Generated fictional data only.',
    schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'
  },
  event: [{ listen: 'prerequest', script: { type: 'text/javascript', exec: `
if (!pm.environment.get('runId')) {
  const id = Date.now().toString();
  pm.environment.set('runId', id);
  pm.environment.set('firstname', 'AlgoQA'+id.slice(-6));
  pm.environment.set('lastname', 'Fictional'+id.slice(-5));
}
`.split('\n') } }],
  item: items
};

const environment = {
  id: '98bd8ad2-4c20-4217-a11b-qa-assessment-env',
  name: 'Algohire QA - Sanitized environment',
  values: [
    { key: 'baseUrl', value: 'https://restful-booker.herokuapp.com', enabled: true },
    { key: 'username', value: '', enabled: true },
    { key: 'password', value: '', enabled: true },
    { key: 'token', value: '', enabled: true },
    { key: 'bookingId', value: '', enabled: true },
    { key: 'zeroNightId', value: '', enabled: true },
    { key: 'invertedDateId', value: '', enabled: true },
    { key: 'negativePriceId', value: '', enabled: true },
    { key: 'runId', value: '', enabled: true },
    { key: 'firstname', value: '', enabled: true },
    { key: 'lastname', value: '', enabled: true }
  ],
  _postman_variable_scope: 'environment',
  _postman_exported_at: new Date().toISOString(),
  _postman_exported_using: 'Codex artifact builder (secrets intentionally blank)'
};

fs.writeFileSync(path.join(root, 'api', 'collection.json'), JSON.stringify(collection, null, 2));
fs.writeFileSync(path.join(root, 'api', 'environment.json'), JSON.stringify(environment, null, 2));
console.log(`Generated ${items.length} requests and sanitized environment.`);
