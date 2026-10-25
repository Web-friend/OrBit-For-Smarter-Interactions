<script lang="ts">
	/**
	 * The verification mail, written as a Gmail-friendly HTML document.
	 *
	 * Email clients are not browsers: the layout uses tables, every style is
	 * inline, and there are no external images or stylesheets. Gmail's IMAP
	 * view shows the same document that SMTP delivers.
	 */
	type Props = {
		/** The six-digit code the account must enter in Settings. */
		code: string;
		/** The display name, when the account has one. */
		name?: string | null;
		/** The address this message was sent to. */
		email: string;
		/** Kept as a prop so the template and the server agree on the wording. */
		expiresInMinutes?: number;
	};

	let { code, name = null, email, expiresInMinutes = 10 }: Props = $props();

	const greeting = $derived(name ? `Hi ${name},` : 'Hi,');
</script>

<!doctype html>
<html lang="en">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<title>Verify your Orbit email</title>
	</head>
	<body style="margin:0;padding:0;background-color:#eef3f8;">
		<!-- Preheader: the line inboxes show next to the subject. -->
		<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
			Your Orbit verification code is {code}. It expires in {expiresInMinutes} minutes.
		</div>

		<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#eef3f8;">
			<tbody>
			<tr>
				<td align="center" style="padding:32px 12px;">
					<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #dbe5ef;">
						<tbody>
						<tr>
							<td style="height:6px;background-color:#06b6d4;background-image:linear-gradient(90deg,#06b6d4,#6366f1);font-size:0;line-height:0;">&nbsp;</td>
						</tr>

						<tr>
							<td style="padding:28px 40px 0 40px;">
								<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
									<tbody>
									<tr>
										<td style="font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;font-weight:800;letter-spacing:3px;color:#0f172a;">
											ORBIT
										</td>
										<td align="right" style="font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:11px;font-weight:600;letter-spacing:1px;color:#0891b2;text-transform:uppercase;">
											Email verification
										</td>
									</tr>
									</tbody>
								</table>
							</td>
						</tr>

						<tr>
							<td style="padding:28px 40px 0 40px;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
								<h1 style="margin:0 0 12px 0;font-size:26px;line-height:1.25;font-weight:750;letter-spacing:-0.5px;color:#0f172a;">
									Confirm your email address
								</h1>
								<p style="margin:0 0 8px 0;font-size:15px;line-height:1.6;color:#334155;">{greeting}</p>
								<p style="margin:0;font-size:15px;line-height:1.6;color:#475569;">
									Enter this code in your Orbit profile settings to verify
									<strong style="color:#0f172a;">{email}</strong>.
								</p>
							</td>
						</tr>

						<tr>
							<td align="center" style="padding:28px 40px 8px 40px;">
								<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="background-color:#ecfeff;border:1px solid #a5f3fc;border-radius:14px;">
									<tbody>
									<tr>
										<td align="center" style="padding:20px 40px;font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:36px;line-height:1;font-weight:700;letter-spacing:10px;color:#0e7490;">
											{code}
										</td>
									</tr>
									</tbody>
								</table>
								<p style="margin:14px 0 0 0;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;line-height:1.5;color:#64748b;">
									This code expires in {expiresInMinutes} minutes.
								</p>
							</td>
						</tr>

						<tr>
							<td style="padding:24px 40px 0 40px;">
								<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid #e2e8f0;">
									<tbody>
									<tr>
										<td style="padding:20px 0 0 0;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;line-height:1.6;color:#64748b;">
											If you did not ask to verify this address, you can ignore this email.
											Nobody can access your account with this code alone.
										</td>
									</tr>
									</tbody>
								</table>
							</td>
						</tr>

						<tr>
							<td style="padding:28px 40px 32px 40px;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;line-height:1.6;color:#94a3b8;">
								Sent by Orbit because an email verification was requested for
								<span style="color:#64748b;">{email}</span>.
								<br />
								Orbit · Make space for what matters.
							</td>
						</tr>
						</tbody>
					</table>

					<p style="margin:18px 0 0 0;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:11px;line-height:1.5;color:#94a3b8;">
						For your security, never forward this code.
					</p>
				</td>
			</tr>
			</tbody>
		</table>
	</body>
</html>
