/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import 'mocha';
import * as assert from 'assert';
import { NoReplyAvatarProvider } from '../noReplyAvatarProvider.js';

suite('GitHub no-reply avatars', () => {
	test('uses the App avatar and preserves the requested size', async () => {
		let calls = 0;
		const provider = new NoReplyAvatarProvider(async id => {
			calls++;
			return { id, type: 'Bot', avatar_url: 'https://avatars.githubusercontent.com/in/15368?v=4' };
		});
		const avatars = await Promise.all([provider.getAvatar('41898282', 32), provider.getAvatar('41898282', 64)]);
		assert.deepStrictEqual({ avatars, calls }, {
			avatars: ['https://avatars.githubusercontent.com/in/15368?v=4&s=32', 'https://avatars.githubusercontent.com/in/15368?v=4&s=64'],
			calls: 1
		});
	});

	test('retains the user avatar and retries failed bot lookups', async () => {
		let calls = 0;
		const provider = new NoReplyAvatarProvider(async id => {
			if (id === 1) {
				return { id, type: 'User', avatar_url: 'https://avatars.githubusercontent.com/u/1?v=4' };
			}
			if (++calls === 1) {
				throw new Error('Network error');
			}
			return { id, type: 'Bot', avatar_url: 'https://avatars.githubusercontent.com/in/10?v=4' };
		});
		assert.deepStrictEqual([
			await provider.getAvatar('1', 32),
			await provider.getAvatar('2', 32),
			await provider.getAvatar('2', 32)
		], [
			'https://avatars.githubusercontent.com/u/1?s=32',
			'https://avatars.githubusercontent.com/u/2?s=32',
			'https://avatars.githubusercontent.com/in/10?v=4&s=32'
		]);
	});
});
