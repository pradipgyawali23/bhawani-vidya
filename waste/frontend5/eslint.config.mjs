import react from "eslint-plugin-react";
export default [{files:["src/**/*.{js,jsx}"],plugins:{react},languageOptions:{parserOptions:{ecmaFeatures:{jsx:true}}},rules:{"react/jsx-uses-vars":"error","react/jsx-uses-react":"error","react/jsx-no-undef":"error","no-unused-vars":"error","no-unreachable":"error","no-dupe-keys":"error"}}];
