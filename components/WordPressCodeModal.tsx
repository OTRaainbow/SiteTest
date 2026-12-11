'use client';

import React, { useState } from 'react';
import {
  X,
  Copy,
  Check,
  Download,
  Code2,
  BookOpen,
  CheckCircle2,
  Server,
  FileArchive,
  Layers,
  Sparkles,
  ExternalLink,
  ChevronLeft,
  Info,
  FolderTree,
  AlertCircle
} from 'lucide-react';
import JSZip from 'jszip';

interface WordPressCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'guide' | 'requirements' | 'files' | 'checklist';
}

export const WordPressCodeModal: React.FC<WordPressCodeModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'guide',
}) => {
  const [activeMainTab, setActiveMainTab] = useState<'guide' | 'requirements' | 'files' | 'checklist'>(initialTab);
  const [activeFile, setActiveFile] = useState<
    'style.css' | 'functions.php' | 'front-page.php' | 'header.php' | 'footer.php' | 'woocommerce.php' | 'single-product.php' | 'index.html' | 'readme.txt'
  >('style.css');

  const [copied, setCopied] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const [zipSuccess, setZipSuccess] = useState(false);

  // Interactive Checklist State
  const [checklist, setChecklist] = useState<{ [key: string]: boolean }>({
    php_version: true,
    wp_install: true,
    theme_upload: false,
    theme_activate: false,
    wc_install: false,
    wc_currency: false,
    wc_aspect_ratio: false,
    menu_setup: false,
    sidebar_menu: false,
    frontpage_assign: false,
    calculator_shortcode: false,
  });

  if (!isOpen) return null;

  const toggleChecklist = (key: string) => {
    setChecklist((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // ==========================================
  // SOURCE CODES
  // ==========================================

  const styleCss = `/*
Theme Name: Molino Paint Store
Theme URI: https://molino-paint.ir
Author: Molino Design Studio
Author URI: https://molino-paint.ir
Description: قالب فروشگاهی مینیمال و بهینه‌سازی شده رنگ و پوشش‌های تخصصی برای وردپرس و ووکامرس (WooCommerce) همراه با طراحی بنتو گرید، سایدبار کلاسیک و محاسبه‌گر هوشمند متراژ رنگ
Version: 1.0.0
Requires at least: 6.0
Tested up to: 6.7
Requires PHP: 7.4
License: GNU General Public License v2 or later
License URI: http://www.gnu.org/licenses/gpl-2.0.html
Text Domain: molino-paint
Domain Path: /languages
Tags: e-commerce, two-columns, custom-menu, right-to-left, grid-layout, minimal, woocommerce
*/

/* ==========================================================
   ۱. یکپارچه‌سازی فونت و فواصل (کدهای ارسالی کاربر)
   ========================================================== */
body, .woocommerce, h1, h2, h3, h4, a, span {
    font-family: 'Vazirmatn', -apple-system, BlinkMacSystemFont, sans-serif !important;
    letter-spacing: -0.02em;
}

/* ساختار کارت‌های محصول مینیمال شبیه دمو */
.woocommerce ul.products li.product, 
.wc-block-grid__product {
    background: transparent !important;
    border: none !important;
    box-shadow: none !important;
    padding: 0 !important;
    margin-bottom: 40px !important;
    text-align: center !important;
    transition: transform 0.25s ease;
}

/* باکس تصویر محصول با پس‌زمینه خاکستری ملایم */
.woocommerce ul.products li.product a img,
.wc-block-grid__product-image img {
    background-color: #f7f7f7 !important;
    padding: 24px !important;
    border-radius: 4px;
    object-fit: contain;
    aspect-ratio: 1 / 1.1;
    margin-bottom: 14px !important;
    transition: background-color 0.2s ease;
}

.woocommerce ul.products li.product:hover a img {
    background-color: #efefef !important;
}

/* عنوان و قیمت مینیمال */
.woocommerce ul.products li.product .woocommerce-loop-product__title,
.wc-block-grid__product-title {
    font-size: 14px !important;
    font-weight: 500 !important;
    color: #222222 !important;
    margin: 8px 0 4px !important;
}

.woocommerce ul.products li.product .price,
.wc-block-grid__product-price {
    font-size: 13px !important;
    font-weight: 600 !important;
    color: #777777 !important;
    margin-bottom: 8px !important;
}

/* مخفی کردن دکمه پیش‌فرض شلوغ خرید و تبدیل به حالت مینیمال */
.woocommerce ul.products li.product .button,
.wc-block-grid__product-add-to-cart .wp-block-button__link {
    background: #111111 !important;
    color: #ffffff !important;
    border-radius: 0 !important;
    font-size: 12px !important;
    font-weight: 400 !important;
    padding: 8px 14px !important;
    opacity: 0;
    transition: opacity 0.25s ease;
}

.woocommerce ul.products li.product:hover .button,
.wc-block-grid__product:hover .wp-block-button__link {
    opacity: 1;
}

/* استایل سایدبار منوی عمودی در خانه کلاسیک */
.classic-home-menu {
    border: 1px solid #f0f0f0;
    border-radius: 4px;
    padding: 15px;
    background: #fff;
}

.classic-home-menu ul {
    list-style: none;
    padding: 0;
    margin: 0;
}

.classic-home-menu li a {
    display: block;
    padding: 10px 12px;
    color: #444;
    text-decoration: none;
    font-size: 13px;
    border-bottom: 1px solid #fafafa;
    transition: all 0.2s ease;
}

.classic-home-menu li a:hover {
    color: #000;
    background: #f9f9f9;
    padding-right: 18px;
}

/* ==========================================================
   ۲. ساختار واکنش‌گرا و بنتو گرید (Bento Grid Styles)
   ========================================================== */
.container {
    max-width: 1280px;
    margin: 0 auto;
    padding: 0 16px;
}

.classic-home-layout {
    display: grid;
    grid-template-columns: 280px 1fr;
    gap: 24px;
    margin: 24px 0 40px;
}

@media (max-width: 1024px) {
    .classic-home-layout {
        grid-template-columns: 1fr;
    }
    .classic-home-menu {
        display: none;
    }
}

.woocommerce ul.products {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 28px;
    list-style: none;
    padding: 0;
    margin: 0;
}

@media (max-width: 992px) {
    .woocommerce ul.products {
        grid-template-columns: repeat(3, 1fr);
    }
}

@media (max-width: 768px) {
    .woocommerce ul.products {
        grid-template-columns: repeat(2, 1fr);
        gap: 16px;
    }
}

@media (max-width: 480px) {
    .woocommerce ul.products {
        grid-template-columns: 1fr;
    }
}

/* بنتو گرید اختصاصی دسته‌بندی‌ها */
.bento-categories-grid {
    display: grid;
    grid-template-columns: repeat(12, 1fr);
    gap: 20px;
    margin: 32px 0;
}

.bento-card {
    background: #f7f7f7;
    border-radius: 8px;
    padding: 24px;
    transition: transform 0.25s ease, background-color 0.2s ease;
    text-decoration: none;
    color: #222;
}

.bento-card:hover {
    background: #efefef;
    transform: translateY(-2px);
}

/* کادرهای ابزار و محاسبه‌گر */
.molino-calculator-box {
    background: #ffffff;
    border: 1px solid #eaeaea;
    border-radius: 8px;
    padding: 24px;
}
`;

  const functionsPhp = `<?php
/**
 * functions.php - راه‌اندازی پوسته وردپرس فروشگاه رنگ مولینو (Molino Paint Store)
 * بهینه‌شده برای ووکامرس، بنتو گرید، محاسبه‌گر لیتراژ رنگ و کاتالوگ شید رال
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit; // خروج در صورت دسترسی مستقیم
}

/**
 * ۱. پیکربندی امکانات پوسته
 */
function molino_paint_theme_setup() {
    // فعال‌سازی تگ عنوان سئو
    add_theme_support( 'title-tag' );

    // فعال‌سازی تصویر شاخص
    add_theme_support( 'post-thumbnails' );

    // فعال‌سازی لوگوی دلخواه
    add_theme_support( 'custom-logo', array(
        'height'      => 80,
        'width'       => 240,
        'flex-height' => true,
        'flex-width'  => true,
    ) );

    // پشتیبانی کامل و رسمی از ووکامرس (WooCommerce)
    add_theme_support( 'woocommerce', array(
        'thumbnail_image_width' => 450,
        'single_image_width'    => 800,
        'product_grid'          => array(
            'default_rows'    => 3,
            'min_rows'        => 1,
            'max_rows'        => 6,
            'default_columns' => 4,
            'min_columns'     => 2,
            'max_columns'     => 5,
        ),
    ) );

    // امکانات گالری ووکامرس
    add_theme_support( 'wc-product-gallery-zoom' );
    add_theme_support( 'wc-product-gallery-lightbox' );
    add_theme_support( 'wc-product-gallery-slider' );

    // پشتیبانی از بلوک‌های عریض گوتنبرگ
    add_theme_support( 'align-wide' );

    // ثبت فهرست‌های ناوبری
    register_nav_menus( array(
        'primary-menu'   => __( 'منوی اصلی سربرگ (هدر)', 'molino-paint' ),
        'classic-sidebar'=> __( 'فهرست عمودی سایدبار خانه کلاسیک', 'molino-paint' ),
        'footer-menu'    => __( 'فهرست دسترسی سریع فوتر', 'molino-paint' ),
    ) );
}
add_action( 'after_setup_theme', 'molino_paint_theme_setup' );

/**
 * ۲. بارگذاری استایل‌ها و فونت وزیرمتن
 */
function molino_paint_enqueue_scripts() {
    // فونت استاندارد Vazirmatn
    wp_enqueue_style( 'vazirmatn-font', 'https://fonts.googleapis.com/css2?family=Vazirmatn:wght@300;400;500;600;700&display=swap', array(), null );

    // استایل اصلی پوسته
    wp_enqueue_style( 'molino-paint-main-style', get_stylesheet_uri(), array(), '1.0.0' );

    // اسکریپت سبد خرید ایجکس ووکامرس
    if ( class_exists( 'WooCommerce' ) ) {
        wp_enqueue_script( 'wc-add-to-cart' );
    }
}
add_action( 'wp_enqueue_scripts', 'molino_paint_enqueue_scripts' );

/**
 * ۳. شورت‌کد محاسبه‌گر آنلاین لیتراژ رنگ [molino_paint_calculator]
 */
function molino_paint_calculator_shortcode() {
    ob_start();
    ?>
    <div class="molino-calculator-box" id="molino-paint-calc">
        <h4 style="margin-top:0; font-size: 16px; font-weight:700;">محاسبه‌گر متراژ و لیتراژ رنگ</h4>
        <p style="font-size: 12px; color: #666;">ابعاد دیوار پروژه را وارد کنید تا لیتراژ رنگ مورد نیاز محاسبه گردد (بر مبنای ۱۲ مترمربع پوشش هر لیتر):</p>
        <div style="display: flex; gap: 12px; flex-wrap: wrap; margin-bottom: 12px;">
            <div style="flex: 1; min-width: 140px;">
                <label style="font-size: 11px; display:block; margin-bottom: 4px;">طول دیوار (متر):</label>
                <input type="number" id="calc-len" value="5" step="0.5" style="width:100%; padding: 6px 10px; border:1px solid #ddd; border-radius:4px; font-size:12px;">
            </div>
            <div style="flex: 1; min-width: 140px;">
                <label style="font-size: 11px; display:block; margin-bottom: 4px;">ارتفاع دیوار (متر):</label>
                <input type="number" id="calc-hgt" value="2.8" step="0.1" style="width:100%; padding: 6px 10px; border:1px solid #ddd; border-radius:4px; font-size:12px;">
            </div>
            <div style="flex: 1; min-width: 140px;">
                <label style="font-size: 11px; display:block; margin-bottom: 4px;">تعداد دست رنگ:</label>
                <select id="calc-coats" style="width:100%; padding: 6px 10px; border:1px solid #ddd; border-radius:4px; font-size:12px;">
                    <option value="1">۱ دست (تک لایه)</option>
                    <option value="2" selected>۲ دست (استاندارد)</option>
                    <option value="3">۳ دست (پوشش کامل سطوح تیره)</option>
                </select>
            </div>
        </div>
        <div style="background: #f7f7f7; padding: 12px 16px; border-radius: 4px; font-size: 13px; font-weight: 600;">
            مقدار رنگ تخمینی مورد نیاز: <span id="calc-result" style="color: #b32b27; font-size: 15px; font-weight: 700;">۲.۳ لیتر</span>
        </div>
        <script>
            function updatePaintCalc() {
                var len = parseFloat(document.getElementById('calc-len').value) || 0;
                var hgt = parseFloat(document.getElementById('calc-hgt').value) || 0;
                var coats = parseInt(document.getElementById('calc-coats').value) || 1;
                var area = len * hgt * coats;
                var liters = (area / 12).toFixed(1);
                document.getElementById('calc-result').innerText = liters + ' لیتر';
            }
            document.getElementById('calc-len').addEventListener('input', updatePaintCalc);
            document.getElementById('calc-hgt').addEventListener('input', updatePaintCalc);
            document.getElementById('calc-coats').addEventListener('change', updatePaintCalc);
        </script>
    </div>
    <?php
    return ob_get_clean();
}
add_shortcode( 'molino_paint_calculator', 'molino_paint_calculator_shortcode' );

/**
 * ۴. شورت‌کد نمایش کارت‌های بنتو گرید دسته‌بندی‌ها [molino_bento_categories]
 */
function molino_bento_categories_shortcode() {
    $terms = get_terms( array(
        'taxonomy'   => 'product_cat',
        'hide_empty' => false,
        'number'     => 6,
    ) );

    if ( empty( $terms ) || is_wp_error( $terms ) ) {
        return '<p>دسته‌بندی یافت نشد.</p>';
    }

    ob_start();
    echo '<div class="bento-categories-grid">';
    foreach ( $terms as $index => $term ) {
        $link = get_term_link( $term );
        $thumbnail_id = get_term_meta( $term->term_id, 'thumbnail_id', true );
        $image = wp_get_attachment_url( $thumbnail_id );
        echo '<a href="' . esc_url( $link ) . '" class="bento-card" style="grid-column: span ' . ( $index % 3 == 0 ? '6' : '3' ) . ';">';
        echo '<h4 style="margin:0 0 6px 0; font-size:15px; font-weight:600;">' . esc_html( $term->name ) . '</h4>';
        echo '<p style="margin:0; font-size:12px; color:#777;">' . sprintf( esc_html__( '%s محصول', 'molino-paint' ), $term->count ) . '</p>';
        echo '</a>';
    }
    echo '</div>';
    return ob_get_clean();
}
add_shortcode( 'molino_bento_categories', 'molino_bento_categories_shortcode' );

/**
 * ۵. سفارشی‌سازی متن دکمه خرید در حلقه محصولات ووکامرس
 */
add_filter( 'woocommerce_product_add_to_cart_text', 'molino_custom_add_to_cart_text' );
function molino_custom_add_to_cart_text() {
    return __( 'افزودن به سبد خرید', 'molino-paint' );
}
`;

  const frontPagePhp = `<?php
/**
 * front-page.php - صفحه اصلی فروشگاه رنگ با طراحی بنتو گرید و سایدبار کلاسیک
 */

get_header(); ?>

<main id="primary" class="site-main container">

    <!-- بخش سایدبار کلاسیک عمودی + اسلایدر بنتو -->
    <div class="classic-home-layout">
        
        <!-- سایدبار منوی عمودی در خانه کلاسیک (طراحی شده بر اساس CSS ارسالی) -->
        <aside class="classic-home-menu">
            <h3 style="font-size: 13px; font-weight: 700; color: #111; margin: 0 0 12px 10px; padding-bottom: 8px; border-bottom: 1px solid #eee;">
                <?php esc_html_e( 'دسته‌بندی‌های رنگ و ابزار', 'molino-paint' ); ?>
            </h3>
            <?php
            if ( has_nav_menu( 'classic-sidebar' ) ) {
                wp_nav_menu( array(
                    'theme_location' => 'classic-sidebar',
                    'container'      => false,
                    'menu_class'     => 'sidebar-nav-list',
                ) );
            } else {
                // نمایش خودکار دسته‌بندی‌های ووکامرس در صورت عدم تنظیم فهرست دستی
                echo '<ul>';
                $product_categories = get_terms( 'product_cat', array( 'number' => 8, 'hide_empty' => false ) );
                if ( ! empty( $product_categories ) && ! is_wp_error( $product_categories ) ) {
                    foreach ( $product_categories as $cat ) {
                        echo '<li><a href="' . esc_url( get_term_link( $cat ) ) . '">' . esc_html( $cat->name ) . '</a></li>';
                    }
                }
                echo '</ul>';
            }
            ?>
            <div style="margin-top: 20px; padding: 12px; background: #fafafa; border-radius: 4px; font-size: 11px;">
                <div style="color: #888;">پشتیبانی فنی و استعلام:</div>
                <div style="font-weight: 700; font-size: 13px; margin-top: 4px;">۰۲۱-۷۲۱۸۲۰۲</div>
            </div>
        </aside>

        <!-- بنر شوکیس اصلی بنتو -->
        <section class="hero-banner" style="background: #f7f7f7; border-radius: 6px; padding: 48px; display: flex; flex-direction: column; justify-content: center;">
            <span style="font-size: 11px; font-weight: 600; color: #b32b27; text-transform: uppercase; margin-bottom: 8px;">
                پوشش‌های نسل جدید پایه آب و اپوکسی
            </span>
            <h1 style="font-size: 32px; font-weight: 800; color: #111111; line-height: 1.3; margin: 0 0 16px 0;">
                برای یک زندگی بهتر و زیباتر؛<br>تولید انواع رنگ‌های سازگار با محیط زیست
            </h1>
            <p style="font-size: 13px; color: #555555; max-width: 520px; line-height: 1.8; margin-bottom: 24px;">
                فرمولاسیون اختصاصی بدون بو، مقاوم در برابر شستشو و اشعه UV همراه با دستگاه‌های ترکیب کامپیوتری بیش از ۲۰۰۰ شید رنگی RAL.
            </p>
            <div>
                <a href="<?php echo esc_url( wc_get_page_permalink( 'shop' ) ); ?>" style="display: inline-block; background: #111111; color: #fff; padding: 10px 24px; font-size: 13px; font-weight: 500; text-decoration: none; border-radius: 2px;">
                    مشاهده کاتالوگ فروشگاه
                </a>
            </div>
        </section>

    </div>

    <!-- بخش حلقه محصولات ووکامرس مینیمال -->
    <section class="products-section" style="margin: 48px 0;">
        <div style="text-align: center; margin-bottom: 32px;">
            <span style="font-size: 12px; font-weight: 600; color: #888888; display: block; margin-bottom: 4px;">
                رنگ و پوشش‌های تخصصی
            </span>
            <h2 style="font-size: 24px; font-weight: 800; color: #111111; margin: 0;">
                کلکسیون محصولات جدید
            </h2>
            <div style="width: 40px; height: 2px; background: #111111; margin: 12px auto 0;"></div>
        </div>

        <div class="woocommerce">
            <?php
            // اجرای کوئری ووکامرس برای نمایش جدیدترین محصولات
            echo do_shortcode( '[products limit="8" columns="4" orderby="date" order="DESC"]' );
            ?>
        </div>
    </section>

    <!-- ابزار محاسبه‌گر لیتراژ رنگ در صفحه اصلی -->
    <section style="margin: 50px 0; background: #fbfbfb; border: 1px solid #f0f0f0; border-radius: 8px; padding: 32px;">
        <?php echo do_shortcode( '[molino_paint_calculator]' ); ?>
    </section>

</main>

<?php get_footer(); ?>
`;

  const headerPhp = `<?php
/**
 * header.php - سربرگ استاندارد وردپرس با رعایت اصول سئو و دسترسی‌پذیری
 */
?><!DOCTYPE html>
<html <?php language_attributes(); ?> dir="rtl">
<head>
    <meta charset="<?php bloginfo( 'charset' ); ?>">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="profile" href="https://gmpg.org/xfn/11">
    <?php wp_head(); ?>
</head>

<body <?php body_class(); ?>>
<?php wp_body_open(); ?>

<div id="page" class="site">

    <!-- نوار اعلان بالای سایت -->
    <div class="top-notification-bar" style="background: #111111; color: #ffffff; font-size: 11px; padding: 8px 0; border-bottom: 1px solid #222;">
        <div class="container" style="display: flex; justify-content: space-between; align-items: center;">
            <div>ارسال رایگان سفارش‌های تخصصی رنگ و ابزار بالای ۸۰۰ هزار تومان به سراسر کشور</div>
            <div style="color: #bbb;">مرکز پشتیبانی و مشاوره تخصصی: ۰۲۱-۷۲۱۸۲۰۲</div>
        </div>
    </div>

    <!-- سربرگ اصلی (Header) -->
    <header id="masthead" class="site-header" style="background: #ffffff; border-bottom: 1px solid #eeeeee; padding: 16px 0;">
        <div class="container" style="display: flex; justify-content: space-between; align-items: center; gap: 20px;">
            
            <!-- لوگوی سایت -->
            <div class="site-branding" style="display: flex; align-items: center; gap: 10px;">
                <?php
                if ( has_custom_logo() ) {
                    the_custom_logo();
                } else {
                    echo '<a href="' . esc_url( home_url( '/' ) ) . '" style="text-decoration:none; color:#111; font-size: 22px; font-weight: 800; letter-spacing: -0.04em;">molino <span style="font-size:11px; font-weight:400; color:#777;">رنگـ‌سرا</span></a>';
                }
                ?>
            </div>

            <!-- فرم جستجوی زنده محصولات ووکامرس -->
            <div class="header-search-box" style="flex: 1; max-width: 480px;">
                <?php if ( class_exists( 'WooCommerce' ) ) : ?>
                    <form role="search" method="get" class="woocommerce-product-search" action="<?php echo esc_url( home_url( '/' ) ); ?>" style="display: flex; border: 1px solid #e0e0e0; border-radius: 20px; overflow: hidden; background: #fafafa;">
                        <input type="search" class="search-field" placeholder="<?php echo esc_attr__( 'جستجوی انواع رنگ، کدهای RAL، غلطک و چسب...', 'molino-paint' ); ?>" value="<?php echo get_search_query(); ?>" name="s" style="flex:1; border:none; background:transparent; padding: 8px 16px; font-size: 12px; outline: none;" />
                        <input type="hidden" name="post_type" value="product" />
                        <button type="submit" value="<?php echo esc_attr_x( 'Search', 'submit button', 'molino-paint' ); ?>" style="background: #111; color: #fff; border:none; padding: 0 16px; font-size: 12px; cursor: pointer;">جستجو</button>
                    </form>
                <?php endif; ?>
            </div>

            <!-- اقدامات کاربر و سبد خرید -->
            <div class="header-actions" style="display: flex; align-items: center; gap: 16px; font-size: 12px;">
                <?php if ( class_exists( 'WooCommerce' ) ) : ?>
                    <a href="<?php echo esc_url( wc_get_cart_url() ); ?>" class="cart-custom-link" style="display: flex; align-items: center; gap: 8px; text-decoration: none; color: #111;">
                        <span style="display: inline-flex; width: 32px; height: 32px; border-radius: 50%; border: 1px solid #ddd; align-items: center; justify-content: center; font-weight: 700;">
                            <?php echo WC()->cart->get_cart_contents_count(); ?>
                        </span>
                        <div style="text-align: right; line-height: 1.2;">
                            <span style="font-size: 10px; color: #888; display: block;">سبد خرید</span>
                            <span style="font-weight: 600;"><?php echo WC()->cart->get_cart_total(); ?></span>
                        </div>
                    </a>
                <?php endif; ?>
            </div>

        </div>
    </header>

    <!-- نوار ناوبری منوی اصلی -->
    <nav id="site-navigation" class="main-navigation" style="background: #ffffff; border-bottom: 1px solid #f0f0f0;">
        <div class="container" style="display: flex; align-items: center; justify-content: space-between;">
            <?php
            wp_nav_menu( array(
                'theme_location' => 'primary-menu',
                'menu_id'        => 'primary-menu',
                'container'      => false,
                'menu_class'     => 'nav-menu',
                'fallback_cb'    => false,
            ) );
            ?>
        </div>
    </nav>
`;

  const footerPhp = `<?php
/**
 * footer.php - پاورقی استاندارد پوسته فروشگاهی رنگ
 */
?>
    <!-- پاورقی سایت -->
    <footer id="colophon" class="site-footer" style="background: #18181b; color: #e4e4e7; margin-top: 64px; padding: 48px 0 24px; border-top: 1px solid #27272a; font-size: 12px;">
        <div class="container">
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 32px; margin-bottom: 40px;">
                
                <!-- ستون ۱: درباره رنگ‌سرا -->
                <div>
                    <h4 style="color: #ffffff; font-size: 14px; font-weight: 700; margin-top: 0; margin-bottom: 12px;">فروشگاه تخصصی رنگ و ابزار مولینو</h4>
                    <p style="color: #a1a1aa; line-height: 1.8; font-size: 12px;">
                        تأمین‌کننده انواع رنگ‌های ساختمانی، اکریلیک، روغنی، صنعتی و پوشش‌های مقاوم با ترکیب تخصصی رنگ‌های کاتالوگ RAL.
                    </p>
                    <div style="margin-top: 12px; color: #a1a1aa;">
                        تلفن تماس: <strong>۰۲۱-۷۲۱۸۲۰۲</strong><br>
                        آدرس: تهران، خیابان شریعتی، مجتمع تجاری رنگین
                    </div>
                </div>

                <!-- ستون ۲: دسترسی سریع -->
                <div>
                    <h4 style="color: #ffffff; font-size: 14px; font-weight: 700; margin-top: 0; margin-bottom: 12px;">دسترسی سریع</h4>
                    <ul style="list-style: none; padding: 0; margin: 0; line-height: 2;">
                        <li><a href="<?php echo esc_url( home_url( '/' ) ); ?>" style="color: #a1a1aa; text-decoration: none;">صفحه اصلی</a></li>
                        <li><a href="<?php echo esc_url( wc_get_page_permalink( 'shop' ) ); ?>" style="color: #a1a1aa; text-decoration: none;">فروشگاه رنگ و ابزار</a></li>
                        <li><a href="<?php echo esc_url( wc_get_cart_url() ); ?>" style="color: #a1a1aa; text-decoration: none;">سبد خرید و تسویه‌حساب</a></li>
                        <li><a href="<?php echo esc_url( get_privacy_policy_url() ); ?>" style="color: #a1a1aa; text-decoration: none;">قوانین و حریم خصوصی</a></li>
                    </ul>
                </div>

                <!-- ستون ۳: خدمات مشتریان -->
                <div>
                    <h4 style="color: #ffffff; font-size: 14px; font-weight: 700; margin-top: 0; margin-bottom: 12px;">خدمات مشتریان</h4>
                    <ul style="list-style: none; padding: 0; margin: 0; line-height: 2; color: #a1a1aa;">
                        <li>ارسال سریع با بسته‌بندی ایمن ضد نشت</li>
                        <li>مشاوره رایگان انتخاب پایه رنگ و ترکیب</li>
                        <li>تضمین کیفیت و تطابق با کدهای استاندارد RAL</li>
                        <li>فروش عمده به همکاران و پیمانکاران</li>
                    </ul>
                </div>

                <!-- ستون ۴: مجوزها و ضمانت -->
                <div>
                    <h4 style="color: #ffffff; font-size: 14px; font-weight: 700; margin-top: 0; margin-bottom: 12px;">مجوزها و نماد اعتماد</h4>
                    <p style="color: #a1a1aa; line-height: 1.6;">
                        دارای نماد اعتماد الکترونیکی (اینماد) و عضو اتحادیه صنف تولیدکنندگان و فروشندگان رنگ و ابزار.
                    </p>
                </div>

            </div>

            <!-- کپی‌رایت -->
            <div style="border-top: 1px solid #27272a; padding-top: 20px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; color: #71717a;">
                <div>
                    &copy; <?php echo date( 'Y' ); ?> فروشگاه تخصصی رنگ مولینو. کلیه حقوق محفوظ است.
                </div>
                <div>
                    طراحی و بهینه‌سازی شده بر مبنای WooCommerce و Bento Grid
                </div>
            </div>
        </div>
    </footer>
</div><!-- #page -->

<?php wp_footer(); ?>
</body>
</html>
`;

  const woocommercePhp = `<?php
/**
 * woocommerce.php - تمپلت اصلی ادغام ووکامرس برای حفظ استایل مینیمال در تمام برگه‌ها
 */

get_header(); ?>

<main id="primary" class="site-main container" style="margin: 40px auto;">
    <div class="woocommerce-page-wrapper">
        <?php woocommerce_content(); ?>
    </div>
</main>

<?php get_footer(); ?>
`;

  const singleProductPhp = `<?php
/**
 * single-product.php - قالب اختصاصی صفحه جزئیات رنگ در ووکامرس
 */

get_header(); ?>

<main id="primary" class="site-main container" style="margin: 40px auto;">
    <?php
    while ( have_posts() ) :
        the_post();
        wc_get_template_part( 'content', 'single-product' );
    endwhile;
    ?>

    <!-- راهنمای مقدار مصرف رنگ در صفحه تکی -->
    <div style="margin-top: 40px; padding: 24px; background: #f9f9f9; border: 1px solid #eee; border-radius: 6px;">
        <h4 style="margin: 0 0 8px 0; font-size: 15px; font-weight: 700;">محاسبه مصرف این رنگ:</h4>
        <p style="font-size: 12px; color: #666; margin-bottom: 16px;">
            هر کیلوگرم از این محصول به طور متوسط ۶ تا ۸ متر مربع را در دو دست رنگ‌آمیزی پوشش می‌دهد.
        </p>
        <?php echo do_shortcode( '[molino_paint_calculator]' ); ?>
    </div>
</main>

<?php get_footer(); ?>
`;

  const indexHtml = `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>فروشگاه تخصصی رنگ و ابزار مولینو | Molino Paint Store</title>
  <!-- Vazirmatn Font -->
  <link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@300;400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="style.css">
</head>
<body class="woocommerce woocommerce-page">

  <div class="container classic-home-layout">
    <aside class="classic-home-menu">
      <h3 style="font-size: 13px; font-weight: 700; margin-bottom: 10px;">دسته‌بندی‌ها</h3>
      <ul>
        <li><a href="#">رنگ‌های ساختمانی و اکریلیک</a></li>
        <li><a href="#">رنگ‌های روغنی و آلکیدی</a></li>
        <li><a href="#">پوشش‌های صنعتی و اپوکسی</a></li>
        <li><a href="#">اسپری‌های رنگ صنعتی</a></li>
        <li><a href="#">ابزارآلات، غلطک و قلم‌مو</a></li>
      </ul>
    </aside>

    <main>
      <div class="woocommerce">
        <ul class="products">
          <li class="product">
            <a href="#">
              <div style="aspect-ratio:1/1.1;background:#f2f1ee;border-radius:6px;display:flex;align-items:center;justify-content:center;color:#646460;font-size:12px;">رنگ اکریلیک مات</div>
              <h2 class="woocommerce-loop-product__title">رنگ اکریلیک مات پایه آب پرمیوم مولینو</h2>
              <span class="price">۳۴۵,۰۰۰ تومان</span>
            </a>
            <a href="#" class="button">افزودن به سبد خرید</a>
          </li>
          <li class="product">
            <a href="#">
              <div style="aspect-ratio:1/1.1;background:#f2f1ee;border-radius:6px;display:flex;align-items:center;justify-content:center;color:#646460;font-size:12px;">اپوکسی کف صنعتی</div>
              <h2 class="woocommerce-loop-product__title">رنگ اپوکسی کف ضدسایش صنعتی دوجزئی</h2>
              <span class="price">۱,۸۵۰,۰۰۰ تومان</span>
            </a>
            <a href="#" class="button">افزودن به سبد خرید</a>
          </li>
        </ul>
      </div>
    </main>
  </div>

</body>
</html>`;

  const readmeTxt = `====================================================================
راهنمای جامع نصب و راه‌اندازی قالب وردپرس رنگ مولینو (Molino Paint Store)
====================================================================

نیازمندی‌های سیستم و سرور:
- وردپرس نسخه 6.0 یا بالاتر
- ووکامرس (WooCommerce) نسخه 8.0 یا بالاتر
- PHP نسخه 7.4 تا 8.3 (پیشنهادی: PHP 8.1+)
- فعال بودن توابع cURL و GD / Imagick در هاست
- حافظه رم اختصاص‌یافته به وردپرس (WP Memory Limit): حداقل 256MB

مراحل نصب پوسته:
۱. فایل ZIP پوسته (molino-paint-theme.zip) را از پنجره دانلود دریافت کنید.
۲. وارد پیشخوان وردپرس شوید: نمایش > پوسته‌ها > افزودن پوسته تازه > بارگذاری پوسته.
۳. فایل ZIP را انتخاب و دکمه «نصب» و سپس «فعال‌سازی» را بزنید.
   (یا محتویات پوشه را در مسیر /wp-content/themes/molino-paint/ آپلود فرمایید)

تنظیمات ووکامرس:
۱. افزونه WooCommerce را فعال کنید.
۲. در ووکامرس > پیکربندی > همگانی: واحد پولی را روی «تومان ایران» قرار دهید.
۳. در بخش نمایش > سفارشی‌سازی > ووکامرس > تصاویر محصول:
   - نسبت برش تصاویر را روی سفارشی با تناسب 1 به 1.1 تنظیم نمایید.

تنظیم فهرست‌ها:
۱. به بخش نمایش > فهرست‌ها بروید.
۲. دو فهرست بسازید:
   - منوی سربرگ (به مکان «منوی اصلی سربرگ» اختصاص دهید)
   - منوی عمودی سایدبار دسته‌بندی‌ها (به مکان «فهرست عمودی سایدبار خانه کلاسیک» اختصاص دهید)

شورت‌کدهای اختصاصی قابل استفاده در برگه یا المنتور / گوتنبرگ:
- محاسبه‌گر لیتراژ رنگ: [molino_paint_calculator]
- نمایش بنتو گرید دسته‌بندی‌ها: [molino_bento_categories]
- نمایش محصولات جدید: [products limit="8" columns="4"]
`;

  // Map to get code based on active file
  const getFileContent = (file: string) => {
    switch (file) {
      case 'style.css':
        return styleCss;
      case 'functions.php':
        return functionsPhp;
      case 'front-page.php':
        return frontPagePhp;
      case 'header.php':
        return headerPhp;
      case 'footer.php':
        return footerPhp;
      case 'woocommerce.php':
        return woocommercePhp;
      case 'single-product.php':
        return singleProductPhp;
      case 'index.html':
        return indexHtml;
      case 'readme.txt':
        return readmeTxt;
      default:
        return styleCss;
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(getFileContent(activeFile));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadSingleFile = () => {
    const content = getFileContent(activeFile);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = activeFile;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Download complete WordPress theme as a valid ZIP package
  const handleDownloadZipBundle = async () => {
    try {
      setIsZipping(true);
      const zip = new JSZip();

      // Put files in the theme folder: molino-paint/
      const themeFolder = zip.folder('molino-paint');
      if (themeFolder) {
        themeFolder.file('style.css', styleCss);
        themeFolder.file('functions.php', functionsPhp);
        themeFolder.file('index.php', frontPagePhp);
        themeFolder.file('front-page.php', frontPagePhp);
        themeFolder.file('header.php', headerPhp);
        themeFolder.file('footer.php', footerPhp);
        themeFolder.file('woocommerce.php', woocommercePhp);
        themeFolder.file('single-product.php', singleProductPhp);
        themeFolder.file('index.html', indexHtml);
        themeFolder.file('README.txt', readmeTxt);
      }

      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'molino-paint-theme.zip';
      link.click();
      URL.revokeObjectURL(url);

      setZipSuccess(true);
      setTimeout(() => setZipSuccess(false), 4000);
    } catch (err) {
      console.error('Error generating zip:', err);
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-xs">
      <div className="bg-[#121214] text-white rounded-t-2xl sm:rounded-xl shadow-2xl max-w-5xl w-full overflow-hidden border border-gray-800 flex flex-col h-[92dvh] sm:h-[90vh]">
        {/* Mobile Drag Handle */}
        <div
          className="sm:hidden w-10 h-1 rounded-full bg-white/20 mx-auto mt-2.5 shrink-0"
          aria-hidden="true"
        />

        {/* Modal Top Header */}
        <div className="flex items-center justify-between gap-2 px-4 sm:px-6 py-3 sm:py-3.5 border-b border-gray-800 bg-[#18181b] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 hidden sm:flex items-center justify-center shrink-0">
              <Code2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-bold text-white truncate">
                مرکز راه‌اندازی و پکیج قالب وردپرس رنگ مولینو
              </h3>
              <p className="hidden sm:block text-[11px] text-gray-400 truncate">
                ساختار کامل تمپلت‌های ووکامرس، شورت‌کدها، کدهای HTML/CSS و راهنمای گام‌به‌گام
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Direct ZIP Download CTA */}
            <button
              onClick={handleDownloadZipBundle}
              disabled={isZipping}
              className={`min-h-[40px] flex items-center gap-1.5 px-3 sm:px-3.5 rounded-lg text-xs font-semibold cursor-pointer transition-all shadow-xs whitespace-nowrap ${
                zipSuccess
                  ? 'bg-emerald-600 text-white'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-black font-bold'
              }`}
            >
              {isZipping ? (
                <span>در حال ساخت...</span>
              ) : zipSuccess ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>ذخیره شد</span>
                </>
              ) : (
                <>
                  <FileArchive className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">دانلود مستقیم قالب (molino-paint.zip)</span>
                  <span className="sm:hidden">دانلود ZIP</span>
                </>
              )}
            </button>

            <button
              onClick={onClose}
              aria-label="بستن پنجره"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Primary Tabs Navigation Bar (Horizontally Scrollable on Phones) */}
        <div className="flex items-center px-4 sm:px-6 py-2 bg-[#1c1c20] border-b border-gray-800 shrink-0 overflow-x-auto no-scrollbar text-xs">
          <div className="flex items-center gap-1.5 flex-nowrap">
            <button
              onClick={() => setActiveMainTab('guide')}
              className={`min-h-[38px] flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeMainTab === 'guide'
                  ? 'bg-white text-black font-bold'
                  : 'text-gray-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>مراحل بعدی و راهنمای نصب</span>
            </button>

            <button
              onClick={() => setActiveMainTab('requirements')}
              className={`min-h-[38px] flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeMainTab === 'requirements'
                  ? 'bg-white text-black font-bold'
                  : 'text-gray-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Server className="w-3.5 h-3.5" />
              <span>پیش‌نیازهای سیستم</span>
            </button>

            <button
              onClick={() => setActiveMainTab('files')}
              className={`min-h-[38px] flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeMainTab === 'files'
                  ? 'bg-white text-black font-bold'
                  : 'text-gray-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>فایل‌های قالب ({activeFile})</span>
            </button>

            <button
              onClick={() => setActiveMainTab('checklist')}
              className={`min-h-[38px] flex items-center gap-1.5 px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeMainTab === 'checklist'
                  ? 'bg-white text-black font-bold'
                  : 'text-gray-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>چک‌لیست نصب</span>
            </button>
          </div>
        </div>

        {/* Tab 1: Step-by-Step Next Steps Guide */}
        {activeMainTab === 'guide' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-6 text-sm text-gray-200">
            <div className="bg-gradient-to-r from-emerald-950/40 to-black/30 p-5 rounded-lg border border-emerald-500/20">
              <h4 className="text-base font-bold text-white mb-2 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <span>مراحل راه‌اندازی و اجرای پوسته فروشگاهی رنگ در وردپرس</span>
              </h4>
              <p className="text-xs text-gray-300 leading-relaxed font-light">
                تمامی نیازمندی‌ها، کدهای HTML/CSS، استایل‌های ووکامرس، شورت‌کدهای رنگ و قالب‌های PHP آماده‌سازی شده‌اند. برای نصب و اجرای بدون نقص سایت فروشگاهی، مراحل زیر را به ترتیب طی نمایید:
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Step 1 */}
              <div className="p-4 rounded-lg bg-[#18181b] border border-gray-800 space-y-2">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center text-[11px]">
                    ۱
                  </span>
                  <span>دانلود و بارگذاری پکیج پوسته</span>
                </div>
                <p className="text-xs text-gray-400 leading-relaxed">
                  روی دکمه سبز رنگ <strong>«دانلود مستقیم قالب (molino-paint.zip)»</strong> در بالای صفحه کلیک کنید. سپس در پیشخوان وردپرس به مسیر <code>نمایش &gt; پوسته‌ها &gt; افزودن پوسته تازه &gt; بارگذاری پوسته</code> رفته و فایل ZIP را آپلود و دکمه <strong>«فعال‌سازی»</strong> را بزنید.
                </p>
              </div>

              {/* Step 2 */}
              <div className="p-4 rounded-lg bg-[#18181b] border border-gray-800 space-y-2">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center text-[11px]">
                    ۲
                  </span>
                  <span>نصب و پیکربندی ووکامرس (WooCommerce)</span>
                </div>
                <p className="text-xs text-gray-400 leading-relaxed">
                  از منوی <code>افزونه‌ها &gt; افزودن</code>، افزونه رسمی <strong>WooCommerce</strong> را نصب و فعال کنید. در بخش پیکربندی، واحد پول را روی <strong>«تومان ایران»</strong> قرار دهید.
                </p>
              </div>

              {/* Step 3 */}
              <div className="p-4 rounded-lg bg-[#18181b] border border-gray-800 space-y-2">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center text-[11px]">
                    ۳
                  </span>
                  <span>تنظیم تصاویر کاتالوگ (تناسب ۱ به ۱.۱ و کادر مینیمال)</span>
                </div>
                <p className="text-xs text-gray-400 leading-relaxed">
                  برای سازگاری ۱۰۰٪ با کدهای ارسالی CSS شما، تصاویر محصول با پس‌زمینه خاکستری ملایم <code>#f7f7f7</code> و نسبت <code>aspect-ratio: 1 / 1.1</code> بارگذاری می‌شوند. در <code>نمایش &gt; سفارشی‌سازی &gt; ووکامرس &gt; تصاویر محصول</code>، گزینه برش سفارشی را روی نسبت 1:1.1 قرار دهید.
                </p>
              </div>

              {/* Step 4 */}
              <div className="p-4 rounded-lg bg-[#18181b] border border-gray-800 space-y-2">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center text-[11px]">
                    ۴
                  </span>
                  <span>تنظیم فهرست‌های ناوبری (منوی اصلی و سایدبار کلاسیک)</span>
                </div>
                <p className="text-xs text-gray-400 leading-relaxed">
                  در منوی <code>نمایش &gt; فهرست‌ها</code> دو فهرست ایجاد کنید:
                  <br />• <strong>منوی سربرگ:</strong> به جایگاه «منوی اصلی سربرگ» اختصاص دهید.
                  <br />• <strong>فهرست دسته‌بندی‌های رنگ:</strong> به جایگاه «فهرست عمودی سایدبار خانه کلاسیک» اختصاص دهید تا دقیقاً در سایدبار سمت راست دمو نمایش یابد.
                </p>
              </div>

              {/* Step 5 */}
              <div className="p-4 rounded-lg bg-[#18181b] border border-gray-800 space-y-2">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center text-[11px]">
                    ۵
                  </span>
                  <span>استفاده از شورت‌کدهای رنگ و محاسبه‌گر</span>
                </div>
                <p className="text-xs text-gray-400 leading-relaxed">
                  کدهای آماده برای ابزارهای پیشرفته رنگ در فایل <code>functions.php</code> قرار دارند:
                  <br />• <code>[molino_paint_calculator]</code>: ابزار آنلاین متراژ و لیتراژ مصرف رنگ
                  <br />• <code>[molino_bento_categories]</code>: نمایش کارتی و بنتو گرید دسته‌ها
                </p>
              </div>

              {/* Step 6 */}
              <div className="p-4 rounded-lg bg-[#18181b] border border-gray-800 space-y-2">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center text-[11px]">
                    ۶
                  </span>
                  <span>انتخاب برگه نخست پوسته (Front Page)</span>
                </div>
                <p className="text-xs text-gray-400 leading-relaxed">
                  به منوی <code>تنظیمات &gt; خواندن</code> بروید و در بخش «صفحه اصلی شما نمایش می‌دهد»، حالت «یک برگه یکتا» را انتخاب نموده و یک برگه خالی به نام «خانه» بسازید و انتخاب کنید. تمپلت <code>front-page.php</code> به صورت خودکار دموی کلاسیک و بنتو را بارگذاری خواهد کرد.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Requirements */}
        {activeMainTab === 'requirements' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-5 text-sm text-gray-200">
            <h4 className="text-sm font-bold text-white mb-2">پیش‌نیازهای نرم‌افزاری و نیازمندی‌های هاست وردپرس</h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="p-4 bg-[#18181b] border border-gray-800 rounded-lg space-y-1">
                <div className="text-[11px] text-gray-400">نسخه PHP</div>
                <div className="text-base font-bold text-emerald-400">PHP 7.4 تا 8.3+</div>
                <div className="text-xs text-gray-500">پیشنهادی: PHP 8.1 یا 8.2 با اکستنشن‌های cURL و GD</div>
              </div>

              <div className="p-4 bg-[#18181b] border border-gray-800 rounded-lg space-y-1">
                <div className="text-[11px] text-gray-400">پایگاه داده MySQL</div>
                <div className="text-base font-bold text-emerald-400">MySQL 5.7+ / MariaDB 10.4+</div>
                <div className="text-xs text-gray-500">با انکودینگ utf8mb4_persian_ci جهت حروف فارسی</div>
              </div>

              <div className="p-4 bg-[#18181b] border border-gray-800 rounded-lg space-y-1">
                <div className="text-[11px] text-gray-400">حافظه رم وردپرس</div>
                <div className="text-base font-bold text-emerald-400">WP Memory Limit: 256M+</div>
                <div className="text-xs text-gray-500">توصیه شده: 512MB برای فروشگاه‌های ووکامرس پرمحصول</div>
              </div>

              <div className="p-4 bg-[#18181b] border border-gray-800 rounded-lg space-y-1">
                <div className="text-[11px] text-gray-400">نسخه وردپرس</div>
                <div className="text-base font-bold text-emerald-400">WordPress 6.0 تا 6.7+</div>
                <div className="text-xs text-gray-500">سازگار کامل با ویرایشگر گوتنبرگ و صفحه‌ساز المنتور</div>
              </div>

              <div className="p-4 bg-[#18181b] border border-gray-800 rounded-lg space-y-1">
                <div className="text-[11px] text-gray-400">افزونه فروشگاه‌ساز</div>
                <div className="text-base font-bold text-emerald-400">WooCommerce 8.0+</div>
                <div className="text-xs text-gray-500">تمامی هوک‌های استاندارد کارت محصول فعال هستند</div>
              </div>

              <div className="p-4 bg-[#18181b] border border-gray-800 rounded-lg space-y-1">
                <div className="text-[11px] text-gray-400">فونت و راست‌چین (RTL)</div>
                <div className="text-base font-bold text-emerald-400">فونت Vazirmatn خودکار</div>
                <div className="text-xs text-gray-500">بدون نیاز به نصب دستی، از طریق CDN بارگذاری می‌گردد</div>
              </div>
            </div>

            <div className="bg-[#18181b] p-4 sm:p-5 rounded-lg border border-gray-800 mt-4 sm:mt-6">
              <h5 className="font-bold text-white text-xs mb-3 flex items-center gap-2">
                <FolderTree className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="leading-relaxed">ساختار فایل‌های قالب در مسیر <code className="break-all">/wp-content/themes/molino-paint/</code></span>
              </h5>
              <div className="overflow-x-auto font-mono text-[11px] sm:text-xs text-gray-300 leading-relaxed bg-[#0d0d0f] p-3.5 sm:p-4 rounded border border-gray-800" dir="ltr">
                {`molino-paint/
├── style.css             # استایل‌های اصلی، هدر وردپرس، کدهای CSS ارسالی کاربر و بنتو
├── functions.php         # پیکربندی ووکامرس، شورت‌کدها، منوها و انکیو اسکریپت‌ها
├── index.php             # فایل پیش‌فرض هسته وردپرس
├── front-page.php        # قالب صفحه نخست (سایدبار عمودی، بنر اصلی و گرید محصولات)
├── header.php            # سربرگ با جستجوی ووکامرس، اعلان بالا و سبد خرید
├── footer.php            # پاورقی ۴ ستونه، اطلاعات تماس، پشتیبانی و نمادها
├── woocommerce.php       # قالب یکپارچه صفحات ووکامرس (آرشیو، دسته‌ها و جستجو)
├── single-product.php    # قالب صفحه تکی رنگ با شید کاتالوگ و محاسبه‌گر
├── index.html            # نسخه خام تک‌فایلی HTML برای آزمایش مستقیم
└── README.txt            # راهنمای متنی و مستندات فارسی`}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Complete Source Code Viewer */}
        {activeMainTab === 'files' && (
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Sub-file selectors */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-4 sm:px-6 py-2.5 bg-[#18181b] border-b border-gray-800 shrink-0">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs">
                {(
                  [
                    'style.css',
                    'functions.php',
                    'front-page.php',
                    'header.php',
                    'footer.php',
                    'woocommerce.php',
                    'single-product.php',
                    'index.html',
                    'readme.txt',
                  ] as const
                ).map((filename) => (
                  <button
                    key={filename}
                    onClick={() => setActiveFile(filename)}
                    className={`px-3 py-1.5 min-h-[34px] rounded text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      activeFile === filename
                        ? 'bg-emerald-600 text-white font-semibold'
                        : 'text-gray-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {filename}
                  </button>
                ))}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={handleCopy}
                  className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 bg-white/10 hover:bg-white/20 text-white text-xs px-3 min-h-[36px] rounded transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'کپی شد!' : 'کپی این فایل'}</span>
                </button>
                <button
                  onClick={handleDownloadSingleFile}
                  className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs px-3 min-h-[36px] rounded font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>دانلود {activeFile}</span>
                </button>
              </div>
            </div>

            {/* Code View Area */}
            <div className="flex-1 overflow-auto p-4 bg-[#0d0d0f] font-mono text-xs leading-relaxed text-gray-300" dir="ltr">
              <pre className="whitespace-pre">{getFileContent(activeFile)}</pre>
            </div>
          </div>
        )}

        {/* Tab 4: Interactive Setup Checklist */}
        {activeMainTab === 'checklist' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-4 text-sm text-gray-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-800">
              <div>
                <h4 className="font-bold text-white text-sm">چک‌لیست بررسی سلامت و آمادگی نصب قالب</h4>
                <p className="text-xs text-gray-400">
                  برای اطمینان از صحت پیاده‌سازی قالب در سایت وردپرس، آیتم‌های زیر را بعد از انجام بررسی و علامت بزنید:
                </p>
              </div>
              <div className="text-xs bg-emerald-950 text-emerald-300 border border-emerald-800 px-3 py-1 rounded-full">
                {Object.values(checklist).filter(Boolean).length} از {Object.keys(checklist).length} مرحله آماده است
              </div>
            </div>

            <div className="space-y-2 pt-2">
              {[
                {
                  id: 'php_version',
                  title: 'بررسی نسخه PHP هاست (حداقل PHP 7.4 و ترجیحاً PHP 8.1+)',
                  desc: 'از بخش ابزارها > سلامت سایت در پیشخوان وردپرس قابل مشاهده است.',
                },
                {
                  id: 'wp_install',
                  title: 'به‌روز بودن هسته وردپرس (نسخه 6.0 به بالا)',
                  desc: 'جهت پشتیبانی از آخرین استانداردهای امنیت و ووکامرس.',
                },
                {
                  id: 'theme_upload',
                  title: 'بارگذاری فایل ZIP پوسته یا انتقال پوشه molino-paint به پوشه themes',
                  desc: 'فایل ZIP ایجاد شده با یک کلیک از طریق دکمه بالای پنجره دریافت می‌شود.',
                },
                {
                  id: 'theme_activate',
                  title: 'فعال‌سازی پوسته در پیشخوان > نمایش > پوسته‌ها',
                  desc: 'پوسته با عنوان Molino Paint Store نمایش می‌یابد.',
                },
                {
                  id: 'wc_install',
                  title: 'نصب و فعال‌سازی افزونه ووکامرس (WooCommerce)',
                  desc: 'برای مدیریت دسته‌ها، محصولات و سبد خرید الزامی است.',
                },
                {
                  id: 'wc_currency',
                  title: 'تنظیم واحد پولی ووکامرس روی «تومان ایران»',
                  desc: 'در مسیر ووکامرس > پیکربندی > همگانی > واحد پولی.',
                },
                {
                  id: 'wc_aspect_ratio',
                  title: 'تنظیم تصاویر بندانگشتی محصول بر روی نسبت ۱ به ۱.۱ با پس‌زمینه #f7f7f7',
                  desc: 'جهت انطباق دقیق با استایل مینیمال CSS کاربر.',
                },
                {
                  id: 'menu_setup',
                  title: 'تعریف منوی اصلی سربرگ و اتصال به جایگاه «منوی اصلی سربرگ»',
                  desc: 'در منوی نمایش > فهرست‌ها.',
                },
                {
                  id: 'sidebar_menu',
                  title: 'تعریف فهرست دسته‌بندی‌ها و اختصاص به «فهرست عمودی سایدبار خانه کلاسیک»',
                  desc: 'برای نمایش سایدبار راست دمو مطابق تصویر نمونه کاربر.',
                },
                {
                  id: 'frontpage_assign',
                  title: 'تنظیم برگه اصلی سایت در «تنظیمات > خواندن» روی برگه یکتا',
                  desc: 'تا فایل front-page.php و بنتو گرید لود گردد.',
                },
                {
                  id: 'calculator_shortcode',
                  title: 'تست شورت‌کد محاسبه‌گر [molino_paint_calculator] در برگه پروژه‌ها یا صفحه اصلی',
                  desc: 'ابزار ویژه نقاشان و مهندسین ساختمان برای برآورد لیتراژ رنگ.',
                },
              ].map((item) => (
                <div
                  key={item.id}
                  onClick={() => toggleChecklist(item.id)}
                  className={`flex items-start gap-3 p-3.5 rounded-lg border transition-colors cursor-pointer ${
                    checklist[item.id]
                      ? 'bg-emerald-950/20 border-emerald-500/30'
                      : 'bg-[#18181b] border-gray-800 hover:border-gray-700'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                      checklist[item.id]
                        ? 'bg-emerald-500 text-black'
                        : 'border border-gray-600 bg-black/40'
                    }`}
                  >
                    {checklist[item.id] && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </div>
                  <div>
                    <div className="font-semibold text-xs text-white flex items-center gap-2">
                      <span>{item.title}</span>
                      {checklist[item.id] && (
                        <span className="text-[10px] text-emerald-400">تأیید شد</span>
                      )}
                    </div>
                    <div className="text-[11px] text-gray-400 mt-0.5">{item.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Modal Footer */}
        <div className="px-4 sm:px-6 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-[#18181b] border-t border-gray-800 flex items-center justify-between text-xs text-gray-400 shrink-0">
          <div className="hidden sm:block">
            <span>سازگار با استانداردهای وردپرس فارسی، ووکامرس و سئو</span>
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
            <button
              onClick={handleDownloadZipBundle}
              className="min-h-[38px] text-emerald-400 hover:text-emerald-300 font-medium hover:underline cursor-pointer flex items-center gap-1.5"
            >
              <FileArchive className="w-3.5 h-3.5" />
              <span>دانلود فایل فشرده ZIP</span>
            </button>
            <span className="hidden sm:inline text-gray-600">|</span>
            <button
              onClick={onClose}
              className="min-h-[38px] px-3 text-white hover:underline cursor-pointer"
            >
              بستن پنجره
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
