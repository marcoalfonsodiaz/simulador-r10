import './style.css';
import { mount } from './app';

document.documentElement.dataset.build = 'r10-v2';

const root = document.querySelector<HTMLElement>('#app');
if (root) mount(root);
