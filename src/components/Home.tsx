import styles from "./styles/home.module.css";

const Home = () => {
  return (
    <div id={styles["container"]}>
      <label id={styles["welcome"]}>Welcome To The Stock Keeper!</label>
      <label id={styles["desc"]}>
        Open the navigation list above and select what you want to do
      </label>
    </div>
  );
};

export default Home;
