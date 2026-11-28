import "rc-tooltip/assets/bootstrap_white.css";
import type { CellFunction } from "./Table";
import Tooltip from "rc-tooltip";

const CommentCell: CellFunction = ({ value }) => {
  if (value) {
    return (
      <>
        <Tooltip
          placement="top"
          trigger={["hover"]}
          overlay={<span>{value}</span>}
        >
          <td>...</td>
        </Tooltip>
      </>
    );
  }
  return <td></td>;
};

export default CommentCell;
