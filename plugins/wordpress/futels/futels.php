<?php
/**
 * Plugin Name:       Futels
 * Plugin URI:        https://www.futels.com/developers
 * Description:       Futels on your WordPress site: a weather box for any union or district of Bangladesh (free), and a scam check box for your readers (needs a Futels API key).
 * Version:           0.2.0
 * Requires at least: 5.8
 * Requires PHP:      7.4
 * Author:            Futels
 * Author URI:        https://www.futels.com
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       futels
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'FUTELS_VERSION', '0.2.0' );
define( 'FUTELS_ORIGIN', 'https://www.futels.com' );

/** The 64 district keys the weather box takes. */
function futels_districts() {
	return array( 'dhaka', 'gazipur', 'narayanganj', 'narsingdi', 'munshiganj', 'manikganj', 'tangail', 'kishoreganj', 'faridpur', 'gopalganj', 'madaripur', 'rajbari', 'shariatpur', 'mymensingh', 'jamalpur', 'netrokona', 'sherpur', 'chattogram', 'coxsbazar', 'cumilla', 'feni', 'noakhali', 'lakshmipur', 'chandpur', 'brahmanbaria', 'rangamati', 'khagrachhari', 'bandarban', 'rajshahi', 'bogura', 'pabna', 'sirajganj', 'natore', 'naogaon', 'chapainawabganj', 'joypurhat', 'rangpur', 'dinajpur', 'thakurgaon', 'panchagarh', 'nilphamari', 'lalmonirhat', 'kurigram', 'gaibandha', 'khulna', 'jashore', 'satkhira', 'bagerhat', 'narail', 'magura', 'jhenaidah', 'kushtia', 'chuadanga', 'meherpur', 'barishal', 'bhola', 'patuakhali', 'pirojpur', 'jhalokathi', 'barguna', 'sylhet', 'moulvibazar', 'habiganj', 'sunamganj' );
}

/** The id of a union, paurashava or city area as futels.com/developers gives it (u2433), or '' when it isn't one. */
function futels_place_id( $value ) {
	$value = strtolower( trim( (string) $value ) );
	return preg_match( '/^[ucpx][0-9]{1,5}$/', $value ) ? $value : '';
}

/**
 * [futels_climate place="u2433" lang="bn" theme="light" days="4" height="230"] for a union, or
 * [futels_climate district="sylhet"] for a district's town. With neither, the one chosen in Settings > Futels.
 * The Futels Climate weather box, shown in a frame from futels.com. It keeps itself up to date. Free.
 */
function futels_climate_shortcode( $atts ) {
	$atts     = shortcode_atts(
		array(
			'place'    => '',
			'district' => '',
			'lang'     => 'bn',
			'theme'    => 'light',
			'days'     => '4',
			'height'   => '',
		),
		$atts,
		'futels_climate'
	);
	$place    = futels_place_id( $atts['place'] );
	$district = in_array( $atts['district'], futels_districts(), true ) ? $atts['district'] : '';
	if ( '' === $place && '' === $district ) {
		$place    = futels_place_id( get_option( 'futels_default_place', '' ) );
		$district = get_option( 'futels_default_district', 'dhaka' );
	}
	$lang     = 'en' === $atts['lang'] ? 'en' : 'bn';
	$theme    = 'dark' === $atts['theme'] ? 'dark' : 'light';
	$days     = max( 0, min( 6, (int) $atts['days'] ) );
	$height   = $atts['height'] ? max( 120, min( 600, (int) $atts['height'] ) ) : ( $days > 0 ? 232 : 150 );
	$src      = add_query_arg(
		array_merge(
			'' !== $place ? array( 'place' => $place ) : array( 'district' => $district ),
			array(
				'lang'  => $lang,
				'theme' => $theme,
				'days'  => $days,
			)
		),
		FUTELS_ORIGIN . '/embed/climate'
	);
	$title = 'bn' === $lang ? 'আবহাওয়া: Futels Climate' : 'Weather: Futels Climate';
	return sprintf(
		'<iframe class="futels-climate" src="%1$s" title="%2$s" loading="lazy" style="width:100%%;max-width:440px;height:%3$dpx;border:0;border-radius:20px;color-scheme:normal" referrerpolicy="strict-origin-when-cross-origin"></iframe>',
		esc_url( $src ),
		esc_attr( $title ),
		$height
	);
}
add_shortcode( 'futels_climate', 'futels_climate_shortcode' );

/**
 * [futels_scam_check lang="bn"]
 * A box where readers paste a message or link and Futels Shield says whether it looks like a scam.
 * Uses the site owner's Futels API key (Settings > Futels); the check runs on your server, so the key never
 * reaches the reader's browser. Each check uses 1 unit of your plan.
 */
function futels_scam_check_shortcode( $atts ) {
	$atts = shortcode_atts( array( 'lang' => 'bn' ), $atts, 'futels_scam_check' );
	$bn   = 'en' !== $atts['lang'];
	$w    = $bn
		? array( 'label' => 'সন্দেহজনক মেসেজ বা লিংক এখানে দিন', 'button' => 'যাচাই করুন', 'dangerous' => 'বিপজ্জনক', 'suspicious' => 'সন্দেহজনক', 'safe' => 'সমস্যা দেখা যায়নি', 'failed' => 'এখন যাচাই করা গেলো না, একটু পরে আবার চেষ্টা করুন।', 'by' => 'যাচাই করেছে Futels Shield' )
		: array( 'label' => 'Paste a suspicious message or link', 'button' => 'Check', 'dangerous' => 'Dangerous', 'suspicious' => 'Suspicious', 'safe' => 'No warning signs', 'failed' => "Couldn't check right now. Please try again in a little while.", 'by' => 'Checked by Futels Shield' );

	$text   = '';
	$result = null;
	$failed = false;
	if ( isset( $_POST['futels_scam_text'], $_POST['futels_scam_nonce'] ) && wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['futels_scam_nonce'] ) ), 'futels_scam_check' ) ) {
		$text = sanitize_textarea_field( wp_unslash( $_POST['futels_scam_text'] ) );
		$text = mb_substr( $text, 0, 5000 );
		if ( '' !== trim( $text ) ) {
			$result = futels_api_post( '/api/v1/shield/check', array( 'text' => $text, 'lang' => $bn ? 'bn' : 'en' ) );
			$failed = is_wp_error( $result ) || empty( $result['verdict'] );
		}
	}

	$colours = array( 'dangerous' => array( '#fbeceb', '#8c1d18' ), 'suspicious' => array( '#fdf3e3', '#7a4a10' ), 'safe' => array( '#e6f0ea', '#24493a' ) );
	ob_start();
	?>
	<form class="futels-scam-check" method="post" style="max-width:560px">
		<label style="display:block;font-weight:600;margin-bottom:6px" for="futels-scam-text"><?php echo esc_html( $w['label'] ); ?></label>
		<textarea id="futels-scam-text" name="futels_scam_text" rows="4" maxlength="5000" style="width:100%;border-radius:12px;padding:10px"><?php echo esc_textarea( $text ); ?></textarea>
		<?php wp_nonce_field( 'futels_scam_check', 'futels_scam_nonce' ); ?>
		<p><button type="submit"><?php echo esc_html( $w['button'] ); ?></button></p>
		<?php if ( $failed ) : ?>
			<p role="status"><?php echo esc_html( $w['failed'] ); ?></p>
		<?php elseif ( is_array( $result ) && isset( $colours[ $result['verdict'] ] ) ) : ?>
			<?php list( $bg, $fg ) = $colours[ $result['verdict'] ]; ?>
			<div role="status" style="background:<?php echo esc_attr( $bg ); ?>;color:<?php echo esc_attr( $fg ); ?>;border-radius:12px;padding:12px 14px">
				<strong><?php echo esc_html( $w[ $result['verdict'] ] ); ?></strong>
				<?php if ( ! empty( $result['reasons'] ) ) : ?>
					<ul>
						<?php foreach ( array_slice( $result['reasons'], 0, 5 ) as $reason ) : ?>
							<li><strong><?php echo esc_html( $reason['title'] ); ?></strong><br><?php echo esc_html( $reason['detail'] ); ?></li>
						<?php endforeach; ?>
					</ul>
				<?php endif; ?>
				<?php if ( ! empty( $result['advice'] ) ) : ?>
					<ul>
						<?php foreach ( $result['advice'] as $line ) : ?>
							<li><?php echo esc_html( $line ); ?></li>
						<?php endforeach; ?>
					</ul>
				<?php endif; ?>
				<small><?php echo esc_html( $w['by'] ); ?> · <?php echo esc_html( $result['note'] ); ?></small>
			</div>
		<?php endif; ?>
	</form>
	<?php
	return ob_get_clean();
}
add_shortcode( 'futels_scam_check', 'futels_scam_check_shortcode' );

/** Calls the Futels API with the key saved in Settings > Futels. Returns the decoded answer or a WP_Error. */
function futels_api_post( $path, $body ) {
	$key = get_option( 'futels_api_key', '' );
	if ( ! preg_match( '/^ftl_live_[A-Za-z0-9]{32}$/', $key ) ) {
		return new WP_Error( 'futels_no_key', 'No Futels API key is saved in Settings > Futels.' );
	}
	$response = wp_remote_post(
		FUTELS_ORIGIN . $path,
		array(
			'timeout' => 15,
			'headers' => array(
				'Authorization' => 'Bearer ' . $key,
				'Content-Type'  => 'application/json',
				'User-Agent'    => 'FutelsWordPress/' . FUTELS_VERSION,
			),
			'body'    => wp_json_encode( $body ),
		)
	);
	if ( is_wp_error( $response ) ) {
		return $response;
	}
	$data = json_decode( wp_remote_retrieve_body( $response ), true );
	if ( 200 !== wp_remote_retrieve_response_code( $response ) || ! is_array( $data ) ) {
		return new WP_Error( 'futels_api', isset( $data['error']['message'] ) ? $data['error']['message'] : 'The Futels API did not answer.' );
	}
	return $data;
}

/* ---------- Settings > Futels ---------- */

function futels_settings_init() {
	register_setting(
		'futels',
		'futels_api_key',
		array(
			'type'              => 'string',
			'sanitize_callback' => function ( $value ) {
				$value = trim( (string) $value );
				return preg_match( '/^ftl_live_[A-Za-z0-9]{32}$/', $value ) ? $value : '';
			},
			'default'           => '',
		)
	);
	register_setting(
		'futels',
		'futels_default_district',
		array(
			'type'              => 'string',
			'sanitize_callback' => function ( $value ) {
				return in_array( $value, futels_districts(), true ) ? $value : 'dhaka';
			},
			'default'           => 'dhaka',
		)
	);
	register_setting(
		'futels',
		'futels_default_place',
		array(
			'type'              => 'string',
			'sanitize_callback' => 'futels_place_id',
			'default'           => '',
		)
	);
}
add_action( 'admin_init', 'futels_settings_init' );

function futels_settings_menu() {
	add_options_page( 'Futels', 'Futels', 'manage_options', 'futels', 'futels_settings_page' );
}
add_action( 'admin_menu', 'futels_settings_menu' );

function futels_settings_page() {
	if ( ! current_user_can( 'manage_options' ) ) {
		return;
	}
	$key = get_option( 'futels_api_key', '' );
	?>
	<div class="wrap">
		<h1>Futels</h1>
		<form method="post" action="options.php">
			<?php settings_fields( 'futels' ); ?>
			<table class="form-table" role="presentation">
				<tr>
					<th scope="row"><label for="futels_default_district">Weather box district</label></th>
					<td>
						<select id="futels_default_district" name="futels_default_district">
							<?php foreach ( futels_districts() as $d ) : ?>
								<option value="<?php echo esc_attr( $d ); ?>" <?php selected( get_option( 'futels_default_district', 'dhaka' ), $d ); ?>><?php echo esc_html( $d ); ?></option>
							<?php endforeach; ?>
						</select>
						<p class="description">The district's town, used when <code>[futels_climate]</code> has no <code>place="…"</code> or <code>district="…"</code>. The weather box is free.</p>
					</td>
				</tr>
				<tr>
					<th scope="row"><label for="futels_default_place">Weather box union</label></th>
					<td>
						<input type="text" id="futels_default_place" name="futels_default_place" value="<?php echo esc_attr( get_option( 'futels_default_place', '' ) ); ?>" class="small-text" style="width:8em" autocomplete="off" placeholder="u2433">
						<p class="description">For your own union, paurashava or city area instead of the district's town: choose it at <a href="https://www.futels.com/developers#weather-box" target="_blank" rel="noopener">futels.com/developers</a> and put here what comes after <code>place=</code> in the code, for example <code>u2433</code>. Leave it empty for the district.</p>
					</td>
				</tr>
				<tr>
					<th scope="row"><label for="futels_api_key">Futels API key</label></th>
					<td>
						<input type="password" id="futels_api_key" name="futels_api_key" value="<?php echo esc_attr( $key ); ?>" class="regular-text" autocomplete="off" placeholder="ftl_live_…">
						<p class="description">Needed only for <code>[futels_scam_check]</code>. Keys come with a paid plan: <a href="https://www.futels.com/developers" target="_blank" rel="noopener">futels.com/developers</a>. The key stays on your server.</p>
					</td>
				</tr>
			</table>
			<?php submit_button(); ?>
		</form>
		<h2>How to use</h2>
		<p><code>[futels_climate place="u2433" lang="bn" theme="light" days="4"]</code> or <code>[futels_climate district="sylhet"]</code>: weather now and the next days for a union or a district's town. The box keeps itself up to date. <code>lang</code> is <code>bn</code> or <code>en</code>, <code>theme</code> is <code>light</code> or <code>dark</code>, <code>days</code> 0 to 6.</p>
		<p><code>[futels_scam_check lang="bn"]</code>: a box where readers paste a message or link to check for scams. Each check uses 1 unit of your plan.</p>
	</div>
	<?php
}

/* ---------- A widget for sidebars ---------- */

class Futels_Climate_Widget extends WP_Widget {
	public function __construct() {
		parent::__construct( 'futels_climate', 'Futels Climate weather', array( 'description' => 'Weather now and the next days for a union or district of Bangladesh.' ) );
	}

	public function widget( $args, $instance ) {
		echo $args['before_widget']; // phpcs:ignore WordPress.Security.EscapeOutput -- from the theme
		if ( ! empty( $instance['title'] ) ) {
			echo $args['before_title'] . esc_html( $instance['title'] ) . $args['after_title']; // phpcs:ignore WordPress.Security.EscapeOutput
		}
		echo futels_climate_shortcode( // phpcs:ignore WordPress.Security.EscapeOutput -- built with esc_url/esc_attr
			array(
				'place'    => isset( $instance['place'] ) ? $instance['place'] : '',
				'district' => isset( $instance['district'] ) ? $instance['district'] : 'dhaka',
				'lang'     => isset( $instance['lang'] ) ? $instance['lang'] : 'bn',
				'days'     => '3',
			)
		);
		echo $args['after_widget']; // phpcs:ignore WordPress.Security.EscapeOutput
	}

	public function form( $instance ) {
		$title    = isset( $instance['title'] ) ? $instance['title'] : '';
		$district = isset( $instance['district'] ) ? $instance['district'] : 'dhaka';
		$place    = isset( $instance['place'] ) ? $instance['place'] : '';
		$lang     = isset( $instance['lang'] ) ? $instance['lang'] : 'bn';
		?>
		<p><label for="<?php echo esc_attr( $this->get_field_id( 'title' ) ); ?>">Title</label>
		<input class="widefat" id="<?php echo esc_attr( $this->get_field_id( 'title' ) ); ?>" name="<?php echo esc_attr( $this->get_field_name( 'title' ) ); ?>" type="text" value="<?php echo esc_attr( $title ); ?>"></p>
		<p><label for="<?php echo esc_attr( $this->get_field_id( 'district' ) ); ?>">District</label>
		<select class="widefat" id="<?php echo esc_attr( $this->get_field_id( 'district' ) ); ?>" name="<?php echo esc_attr( $this->get_field_name( 'district' ) ); ?>">
			<?php foreach ( futels_districts() as $d ) : ?>
				<option value="<?php echo esc_attr( $d ); ?>" <?php selected( $district, $d ); ?>><?php echo esc_html( $d ); ?></option>
			<?php endforeach; ?>
		</select></p>
		<p><label for="<?php echo esc_attr( $this->get_field_id( 'place' ) ); ?>">Union (its id from futels.com/developers, e.g. u2433; empty for the district)</label>
		<input class="widefat" id="<?php echo esc_attr( $this->get_field_id( 'place' ) ); ?>" name="<?php echo esc_attr( $this->get_field_name( 'place' ) ); ?>" type="text" value="<?php echo esc_attr( $place ); ?>"></p>
		<p><label for="<?php echo esc_attr( $this->get_field_id( 'lang' ) ); ?>">Language</label>
		<select class="widefat" id="<?php echo esc_attr( $this->get_field_id( 'lang' ) ); ?>" name="<?php echo esc_attr( $this->get_field_name( 'lang' ) ); ?>">
			<option value="bn" <?php selected( $lang, 'bn' ); ?>>বাংলা</option>
			<option value="en" <?php selected( $lang, 'en' ); ?>>English</option>
		</select></p>
		<?php
	}

	public function update( $new_instance, $old_instance ) {
		return array(
			'title'    => sanitize_text_field( isset( $new_instance['title'] ) ? $new_instance['title'] : '' ),
			'district' => in_array( isset( $new_instance['district'] ) ? $new_instance['district'] : '', futels_districts(), true ) ? $new_instance['district'] : 'dhaka',
			'place'    => futels_place_id( isset( $new_instance['place'] ) ? $new_instance['place'] : '' ),
			'lang'     => ( isset( $new_instance['lang'] ) && 'en' === $new_instance['lang'] ) ? 'en' : 'bn',
		);
	}
}
add_action(
	'widgets_init',
	function () {
		register_widget( 'Futels_Climate_Widget' );
	}
);
