const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

const BASE = ALPHABET.length;

export function encode(n: number): string{
    if(!Number.isSafeInteger(n) || n < 0){
        throw new RangeError(`Cannot encode ${n}`);
    }
    if(n == 0) return '0';
    let result = '';
    while(n > 0){
        result = ALPHABET.charAt(n % BASE) + result;
        n = Math.floor(n / BASE);
    }
    return result;
}