import DefaultTheme from "vitepress/theme";
import Framework from "./components/Framework.vue";
import FrameworkSwitch from "./components/FrameworkSwitch.vue";
import Layout from "./Layout.vue";
import "./custom.css";
import "./frameworks.css";

export default {
	extends: DefaultTheme,
	Layout,
	enhanceApp({ app }) {
		app.component("Framework", Framework);
		app.component("FrameworkSwitch", FrameworkSwitch);
	},
};
