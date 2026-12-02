// react-native-webview 14 types its export as `class WebView<P = undefined>
// extends Component<WebViewProps & P>`. Under @types/react 19.3 a class
// component no longer gets a `ref` prop from JSX, so `<WebView ref={...}>`
// fails to type-check even though the runtime component (a forwardRef with
// an imperative handle) accepts it. Re-export it with the ref typed.
import type { ComponentType, Ref } from 'react';
import { WebView as BaseWebView, type WebViewProps } from 'react-native-webview';

export type { WebViewMessageEvent } from 'react-native-webview';

/** The methods a WebView ref exposes (injectJavaScript, reload, ...). */
export type WebViewHandle = BaseWebView;

export const WebView = BaseWebView as unknown as ComponentType<
  WebViewProps & { ref?: Ref<WebViewHandle> }
>;
