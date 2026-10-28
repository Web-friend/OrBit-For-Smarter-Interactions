<script lang="ts">
	/**
	 * The password reset mail, written as a Gmail-friendly HTML document.
	 *
	 * Email clients are not browsers: the layout uses tables, every style is
	 * inline, and there are no external images or stylesheets. Gmail's IMAP
	 * view shows the same document that SMTP delivers.
	 *
	 * The message includes both a reset link and an eight-digit recovery code.
	 */
	type Props = {
		/** The one-time reset link the account owner must open to choose a new password. */
		resetUrl: string;
		/** The reset page where the recovery code can be entered manually. */
		resetPageUrl: string;
		/** The one-time numeric code for manual entry on the reset page. */
		resetCode: string;
		/** The display name, when the account has one. */
		name?: string | null;
		/** The address this message was sent to. */
		email?: string;
		/** How long the reset link stays valid. */
		expiresInMinutes?: number;
	};

	let {
		resetUrl,
		resetPageUrl,
		resetCode,
		name = null,
		email = '',
		expiresInMinutes = 30
	}: Props = $props();

	const greeting = $derived(name ? `Hi ${name},` : 'Hi,');
</script>

<!doctype html>
<html lang="en">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<title>Reset your Orbit password</title>
	</head>
	<body style="margin:0;padding:0;background-color:#eef3f8;">
		<!-- Preheader: the line inboxes show next to the subject. -->
		<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
			Your Orbit password reset link expires in {expiresInMinutes} minutes.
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
											Password reset
										</td>
									</tr>
									</tbody>
								</table>
							</td>
						</tr>

						<tr>
							<td style="padding:28px 40px 0 40px;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
								<h1 style="margin:0 0 12px 0;font-size:26px;line-height:1.25;font-weight:750;letter-spacing:-0.5px;color:#0f172a;">
									Reset your password
								</h1>
								<p style="margin:0 0 8px 0;font-size:15px;line-height:1.6;color:#334155;">{greeting}</p>
								<p style="margin:0;font-size:15px;line-height:1.6;color:#475569;">
									We received a request to reset the password for your Orbit account. Click the button below, or visit <a href={resetPageUrl} style="color:#5146d8;">the password reset page</a> and enter the recovery code.
								</p>
							</td>
						</tr>

						<tr>
							<td align="center" style="padding:8px 40px 0 40px;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
								<p style="margin:0 0 8px 0;font-size:13px;color:#64748b;">Your eight-digit recovery code</p>
								<p style="display:inline-block;margin:0;padding:12px 20px;border:1px solid #cbd5e1;border-radius:8px;background:#f8fafc;color:#0f172a;font-family:monospace;font-size:24px;font-weight:700;letter-spacing:5px;">{resetCode}</p>
							</td>
						</tr>

						<tr>
							<td align="center" style="padding:28px 40px 8px 40px;">
								<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="background-color:#eef2ff;border:1px solid #c7d2fe;border-radius:14px;">
									<tbody>
									<tr>
										<td align="center" style="padding:20px 40px;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
											<a href={resetUrl} style="display:inline-block;padding:13px 22px;border-radius:8px;background:#5146d8;color:#ffffff;font-size:14px;font-weight:650;text-decoration:none;">Reset password</a>
										</td>
									</tr>
									</tbody>
								</table>
								<p style="margin:14px 0 0 0;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;line-height:1.5;color:#64748b;">
									This link expires in {expiresInMinutes} minutes.
								</p>
							</td>
						</tr>

						<tr>
							<td style="padding:24px 40px 0 40px;">
								<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid #e2e8f0;">
									<tbody>
									<tr>
										<td style="padding:20px 0 0 0;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;line-height:1.6;color:#64748b;">
											If you did not request a password reset, you can safely ignore this email. Your password won’t change.
										</td>
									</tr>
									</tbody>
								</table>
							</td>
						</tr>

						<tr>
							<td style="padding:28px 40px 32px 40px;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;line-height:1.6;color:#94a3b8;">
								This link was sent to <span style="color:#64748b;">{email}</span> because a password reset was requested for your account.
								<br />
								Orbit · Make space for what matters.
							</td>
						</tr>
						</tbody>
					</table>

					<p style="margin:18px 0 0 0;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:11px;line-height:1.5;color:#94a3b8;">
						For your security, never share this reset link or recovery code.
					</p>
				</td>
			</tr>
			</tbody>
		</table>
	</body>
</html>
