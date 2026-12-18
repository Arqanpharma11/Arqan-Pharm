// Run from repository root with Node and sharp installed. No network or writes.
// A zero exit covers staging checks only. Also test current catalog and UI before release.
const fs = require('node:fs');
const crypto = require('node:crypto');
const sharp = require('sharp');
const assert = require('node:assert/strict');
const read = p => fs.readFileSync(p,'utf8');
async function check() {
  const {rows} = JSON.parse(read('data/missing-227-stage.json'));
  const baseline = JSON.parse(read('data/arkan-catalog-pack-audit-20261218.json'));
  const expected = new Map(baseline.missing.filter(([id]) => ![2235,1756,3250,3367,4176].includes(id)));
  assert.equal(expected.size,227);
  const seen = new Set();
  const pending = [];
  let files = 0;
  for (const row of rows) {
    const {id,name,file,status} = row;
    assert.equal(expected.get(id),name, 'Wrong or duplicate code: '+id);
    expected.delete(id);
    if (!file || status !== 'approved' || !row.visualMatch || !row.packConfirmed) pending.push(id);
    if (!file) continue;
    assert.equal(file,'assets/missing-227/'+id+'.svg');
    const svg = read(file);
    const data = svg.match(/href="data:image\/webp;base64,([A-Za-z0-9+/=]+)"/);
    assert(data, 'Missing WebP: '+id);
    const buf = Buffer.from(data[1],'base64');
    const hash = crypto.createHash('sha256').update(buf).digest('hex');
    assert.equal(hash,row.sha256);
    assert.equal(buf.length,row.bytes);
    assert(!seen.has(hash), 'Repeated photo needs review: '+id);
    seen.add(hash);
    const {width,height,format} = await sharp(buf).metadata();
    assert.equal(format,'webp');
    assert.equal(width,row.width);
    assert.equal(height,row.height);
    assert.equal(svg,'<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'"><image width="'+width+'" height="'+height+'" href="data:image/webp;base64,'+data[1]+'"/></svg>');
    await sharp(buf).raw().toBuffer();
    files++;
  }
  assert.equal(expected.size,0);
  console.log(JSON.stringify({codes:rows.length,decoded:files,pending:pending.length}));
  if (pending.length) process.exitCode = 1;
}
check().catch(err=>{console.error(err); process.exitCode=2});
