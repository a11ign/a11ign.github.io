/** Every problem a check has found so far, in the order found. */
export const failures: string[] = [];

/**
 * Records a problem when something is not as it should be.
 * @param ok what the check found: false records the problem
 * @param message the problem, in words
 */
export const check = (ok: unknown, message: string) => {
	if (!ok) failures.push(message);
};
