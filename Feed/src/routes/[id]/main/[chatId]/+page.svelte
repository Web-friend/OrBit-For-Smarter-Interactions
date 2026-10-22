<script lang="ts">
	import Header from '../../../Header.svelte';
	import FriendsTab from '$lib/components/FriendsTab.svelte';
	import ChatWindow from '../components/ChatWindow.svelte';
	import type { ChatPageData } from '$lib/types/chat';

	let { data }: { data: ChatPageData } = $props();
</script>

<svelte:head>
	<title>Chat · Orbit</title>
</svelte:head>

<Header data={{ isGuest: false, userId: String(data.viewerId) }} />

<main class="mx-auto w-full max-w-4xl px-4 pb-28 pt-8 sm:px-6">
	<ChatWindow
		viewerId={data.viewerId}
		chatId={data.chatId}
		partner={data.partner}
		status={data.status}
		token={data.token}
		initialMessages={data.messages}
		requested={data.requested}
		canSend={data.canSend}
	/>
</main>

<FriendsTab viewerId={data.viewerId} />
