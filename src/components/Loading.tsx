import loadingImg from "../assets/loading.png";
import styles from "./styles/loading.module.css";

const Loading = () => {
  return (
    <div id={styles["loading-img-container"]}>
      <img src={loadingImg} />
    </div>
  );
};

export default Loading;
