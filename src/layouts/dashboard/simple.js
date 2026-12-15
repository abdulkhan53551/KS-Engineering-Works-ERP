import React, { memo, Fragment } from 'react'

// store
import { Outlet } from 'react-router-dom'
import SettingOffCanvas from '../../components/setting/SettingOffCanvas';

const Simple = memo((props) => {
    return (
        <Fragment>
            <div id="loading">
            </div>
            <div className="wrapper">
                <Outlet />
            </div>
            <SettingOffCanvas name={true}/>
        </Fragment>
    )
})

export default Simple
