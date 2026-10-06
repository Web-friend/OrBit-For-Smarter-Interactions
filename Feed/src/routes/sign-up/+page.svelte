<script lang="ts">
	import AuthPage from '../Auth/+page.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<AuthPage {form} />
