import { render } from 'svelte/server';
import CommentsLoad from '../src/lib/components/CommentsLoad.svelte';

const comments = [
	{
		id: 1,
		content: 'main',
		author: { name: 'A' },
		replies: [
			{
				id: 2,
				content: 'reply',
				author: { name: 'B' },
				replies: [{ id: 3, content: 'nested', author: { name: 'C' } }]
			}
		]
	}
];

const { body } = render(CommentsLoad, { props: { comments } });

console.log('main:', body.includes('main'));
console.log('reply:', body.includes('reply'));
console.log('nested:', body.includes('nested'));
console.log('nested lists:', (body.match(/class="comments nested"/g) ?? []).length);
console.log('reply lists:', (body.match(/class="comments"/g) ?? []).length);
