import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import reportWebVitals from './reportWebVitals';
import GAInitializer from './components/Analytics/GAInitializer';

// After a new deployment the files of the previous one are gone, so an open page has to load the new version
window.addEventListener('vite:preloadError', (event) => {
	const RELOADED_AT = 'reloadedAt';
	const isRepeated = Date.now() - Number(sessionStorage.getItem(RELOADED_AT)) < 60_000;
	if (!isRepeated) {
		event.preventDefault();
		sessionStorage.setItem(RELOADED_AT, String(Date.now()));
		window.location.reload();
	}
});

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);
root.render(
	<React.StrictMode>
		<GAInitializer>
			<App />
		</GAInitializer>
	</React.StrictMode>
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
