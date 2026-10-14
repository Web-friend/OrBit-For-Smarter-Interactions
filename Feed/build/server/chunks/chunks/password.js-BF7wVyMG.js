import { timingSafeEqual, randomBytes, pbkdf2 } from 'node:crypto';

//#region src/lib/server/password.ts
var ITERATIONS = 31e4;
var KEY_LENGTH = 32;
var DIGEST = "sha256";
function derive(password, salt, iterations) {
	return new Promise((resolve, reject) => {
		pbkdf2(password, salt, iterations, KEY_LENGTH, DIGEST, (error, key) => {
			if (error) reject(error);
			else resolve(key);
		});
	});
}
async function hashPassword(password) {
	const salt = randomBytes(16);
	const key = await derive(password, salt, ITERATIONS);
	return `pbkdf2$${ITERATIONS}$${salt.toString("hex")}$${key.toString("hex")}`;
}
async function verifyPassword(password, stored) {
	const [algorithm, iterationText, saltHex, keyHex] = stored.split("$");
	if (algorithm !== "pbkdf2" || !iterationText || !saltHex || !keyHex) return password === stored;
	const iterations = Number(iterationText);
	const salt = Buffer.from(saltHex, "hex");
	const expected = Buffer.from(keyHex, "hex");
	if (!Number.isSafeInteger(iterations) || iterations < 1 || expected.length !== KEY_LENGTH || salt.length !== 16) return false;
	const actual = await derive(password, salt, iterations);
	return timingSafeEqual(actual, expected);
}

export { hashPassword as h, verifyPassword as v };
//# sourceMappingURL=password.js-BF7wVyMG.js.map
