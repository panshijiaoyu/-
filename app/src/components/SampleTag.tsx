interface Props {
  text?: string
  className?: string
}

/** 轻量标注：把示例数据与真实数据区分开 */
export default function SampleTag({ text = '示例数据', className = '' }: Props) {
  return (
    <span
      className={`chip border border-dashed border-[#D9DEE6] bg-transparent px-1.5 text-[10.5px] font-normal text-[#9AA3AF] ${className}`}
      title="该条为内置示例数据，不代表真实业务数据"
    >
      {text}
    </span>
  )
}
