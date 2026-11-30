/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { getAvatarLink } from './links.js';

interface GitHubAvatarAccount {
	readonly id: number;
	readonly type: string;
	readonly avatar_url: string;
}

/** Resolves and caches GitHub App avatars without assuming the App ID equals its account ID. */
export class NoReplyAvatarProvider {
	private readonly _cache = new Map<string, Promise<string | undefined>>();

	constructor(private readonly _getAccount: (id: number) => PromiseLike<GitHubAvatarAccount>) { }

	async getAvatar(userId: string, size: number): Promise<string> {
		let pending = this._cache.get(userId);
		if (!pending) {
			const accountId = Number(userId);
			if (!Number.isSafeInteger(accountId) || accountId <= 0) {
				return getAvatarLink(userId, size);
			}
			pending = this._resolve(accountId);
			if (this._cache.size >= 512) {
				const oldest = this._cache.keys().next().value;
				if (oldest !== undefined) {
					this._cache.delete(oldest);
				}
			}
			this._cache.set(userId, pending);
		}
		try {
			const avatar = await pending;
			if (avatar) {
				const url = new URL(avatar);
				url.searchParams.set('s', String(size));
				return url.toString();
			}
		} catch {
			// A failed lookup should not hide the original avatar or poison the cache.
			if (this._cache.get(userId) === pending) {
				this._cache.delete(userId);
			}
		}
		return getAvatarLink(userId, size);
	}

	private async _resolve(accountId: number): Promise<string | undefined> {
		const account = await this._getAccount(accountId);
		if (account.id !== accountId) {
			throw new Error('GitHub returned a different account ID');
		}
		if (account.type !== 'Bot') {
			return undefined;
		}
		const avatar = new URL(account.avatar_url);
		if (avatar.protocol !== 'https:') {
			throw new Error('Invalid GitHub avatar URL');
		}
		return avatar.toString();
	}

	clear(): void {
		this._cache.clear();
	}
}
