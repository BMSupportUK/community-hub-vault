const {test,expect}=require('bun:test');
const pin=require('../install-pin.cjs');
test('only a brand-new Mac install is asked for the website PIN',()=>{
 expect(pin.needed({mac:true,markExists:false,storeExists:false})).toBe(true);
 expect(pin.needed({mac:true,markExists:false,storeExists:true})).toBe(false);
 expect(pin.needed({mac:true,markExists:true,storeExists:false})).toBe(false);
 expect(pin.needed({mac:false,markExists:false,storeExists:false})).toBe(false);
});
test('a Mac that already had BM Player is marked so it is never asked',()=>{
 expect(pin.shouldMark({mac:true,markExists:false,storeExists:true})).toBe(true);
 expect(pin.shouldMark({mac:true,markExists:false,storeExists:false})).toBe(false);
 expect(pin.shouldMark({mac:false,markExists:false,storeExists:true})).toBe(false);
});
test('a PIN is six digits however it is typed',()=>{
 expect(pin.clean(' 123 456')).toBe('123456');expect(pin.clean('123-456')).toBe('123456');
 expect(pin.clean('12345')).toBeNull();expect(pin.clean('1234567')).toBeNull();expect(pin.clean('12a456')).toBeNull();expect(pin.clean(null)).toBeNull();
});
test('only the website saying OK opens the app',()=>{
 expect(pin.outcome('BM-PIN-OK')).toBe('ok');expect(pin.outcome('BM-PIN-OK\n')).toBe('ok');
 expect(pin.outcome('BM-PIN-NO')).toBe('wrong');expect(pin.outcome('BM-PIN-WAIT')).toBe('wait');
 expect(pin.outcome('<html>error</html>')).toBe('offline');expect(pin.outcome('')).toBe('offline');
});
