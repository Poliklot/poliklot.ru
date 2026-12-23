export type Invitation = {email: string; role: string; permissions: string[]};

// Each repeated parameter keeps one address and its permissions together.
// Services validate the fields before sharing. None can contain commas.
export function readInvitations(source: URLSearchParams): Invitation[] {
	return source.getAll('invite').map(value => {
		const [email, role = '', ...permissions] = value.split(',');
		return {email, role, permissions};
	});
}

export function appendInvitations(params: URLSearchParams, recipients: Invitation[]) {
	for (const {email, role, permissions} of recipients) {
		params.append('invite', [email, role, ...permissions].join(','));
	}
}
