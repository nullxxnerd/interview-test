import React from 'react';
import { Text, TextInput, StyleSheet } from 'react-native';

/**
 * Extracts fontFamily and fontWeight properties recursively from a React Native style object/array.
 */
const extractFontInfo = (style: any): { fontFamily?: string; fontWeight?: string } => {
  if (!style) return {};
  if (Array.isArray(style)) {
    let result = {};
    for (const subStyle of style) {
      if (subStyle) {
        result = { ...result, ...extractFontInfo(subStyle) };
      }
    }
    return result;
  }
  if (typeof style === 'object') {
    const info: any = {};
    if (style.fontFamily !== undefined) info.fontFamily = style.fontFamily;
    if (style.fontWeight !== undefined) info.fontWeight = style.fontWeight;
    return info;
  }
  return {};
};

/**
 * Maps the style's fontWeight to the corresponding Estedad font family name.
 * If a custom font family is already specified, it will not override it.
 */
const mapFontWeightToFontFamily = (style: any) => {
  const fontInfo = extractFontInfo(style);

  // If a custom font family (other than default/system) is explicitly set, we leave it alone.
  if (
    fontInfo.fontFamily &&
    fontInfo.fontFamily !== 'System' &&
    fontInfo.fontFamily !== 'sans-serif' &&
    fontInfo.fontFamily !== 'normal'
  ) {
    return null;
  }

  const weight = fontInfo.fontWeight;
  let fontFamily = 'Estedad-Regular';

  if (weight) {
    const w = String(weight).toLowerCase();
    if (w === '100' || w === 'thin') {
      fontFamily = 'Estedad-Thin';
    } else if (w === '200' || w === 'extralight' || w === 'extra-light') {
      fontFamily = 'Estedad-ExtraLight';
    } else if (w === '300' || w === 'light') {
      fontFamily = 'Estedad-Light';
    } else if (w === '500' || w === 'medium') {
      fontFamily = 'Estedad-Medium';
    } else if (w === '600' || w === 'semibold') {
      fontFamily = 'Estedad-SemiBold';
    } else if (w === '700' || w === 'bold') {
      fontFamily = 'Estedad-Bold';
    } else if (w === '800' || w === 'extrabold' || w === 'extra-bold') {
      fontFamily = 'Estedad-ExtraBold';
    } else if (w === '900' || w === 'black') {
      fontFamily = 'Estedad-Black';
    }
  }

  // To prevent iOS and Android from attempting double-bolding/distortion
  // on custom bold fonts, we explicitly set fontWeight to 'normal'.
  return {
    fontFamily,
    ...(weight ? { fontWeight: 'normal' as const } : {}),
  };
};

/**
 * Intercepts the default Text and TextInput render functions to apply Estedad as the global default font.
 */
export const initGlobalFonts = () => {
  // Patch Text.render
  const TextRender = (Text as any).render;
  if (TextRender) {
    (Text as any).render = function (props: any, ref: any) {
      if (!props) return TextRender.call(this, props, ref);
      const fontStyle = mapFontWeightToFontFamily(props.style);
      let newProps = props;
      if (fontStyle) {
        newProps = {
          ...props,
          style: [props.style, fontStyle],
        };
      }
      return TextRender.call(this, newProps, ref);
    };
  }

  // Patch TextInput.render
  const TextInputRender = (TextInput as any).render;
  if (TextInputRender) {
    (TextInput as any).render = function (props: any, ref: any) {
      if (!props) return TextInputRender.call(this, props, ref);
      const fontStyle = mapFontWeightToFontFamily(props.style);
      let newProps = props;
      if (fontStyle) {
        newProps = {
          ...props,
          style: [props.style, fontStyle],
        };
      }
      return TextInputRender.call(this, newProps, ref);
    };
  }
};
