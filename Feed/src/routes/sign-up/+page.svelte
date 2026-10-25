<script lang="ts">
	import SignupFlow from '$lib/components/SignupFlow.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<SignupFlow {form} />
