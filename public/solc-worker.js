// Worker klasik (bukan module) karena soljson.js dimuat lewat importScripts.
// ponytail: memanggil solidity_compile langsung tanpa solc/wrapper. Semua sumber
// harus ikut di standard JSON; tambah wrapper kalau butuh import callback.
importScripts('/soljson.js');

const siap = new Promise((selesai) => {
  if (Module.calledRun) selesai();
  else {
    const lama = Module.onRuntimeInitialized;
    Module.onRuntimeInitialized = () => {
      lama?.();
      selesai();
    };
  }
});

self.onmessage = async ({ data: { id, input } }) => {
  try {
    await siap;
    const compile = Module.cwrap('solidity_compile', 'string', ['string', 'number', 'number']);
    const output = compile(input, 0, 0);
    Module.cwrap('solidity_reset', null, [])();
    self.postMessage({ id, output });
  } catch (e) {
    self.postMessage({ id, galat: String(e) });
  }
};
